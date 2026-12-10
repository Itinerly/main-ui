import type { FeatureCollection, LineString } from 'geojson'
import type { ExpressionSpecification } from 'maplibre-gl'
import { useEffect, useMemo } from 'react'
import { Layer, Marker, Source, useMap } from 'react-map-gl/maplibre'
import { fitToCoordinates, type LngLat } from '@/features/map'
import { MAP_INK, routeColor } from '@/shared/lib/colors'
import { useTheme } from '@/shared/lib/theme'
import { cn } from '@/shared/lib/utils'
import { useHover, useStopHover } from './hover'
import type { Alternative, Day, Plan } from './model'

const CASING = 'plan-casing'
const RIDE = 'plan-ride'
const WALK = 'plan-walk'
const ESTIMATE = 'plan-estimate'
const LINE_LAYERS = [RIDE, WALK, ESTIMATE]
/** How close the cursor must be to a line to count as hovering it. */
const HIT_RADIUS_PX = 12
const LINE_WIDTH_PX = 4.5
const FADED_LINE_WIDTH_PX = 3.5
/** A wider line in the ground's colour under each route, so it reads on any street. */
const CASING_WIDTH_PX = 9
const FADED_CASING_WIDTH_PX = 7
const FADED_OPACITY = 0.28

interface RouteLayersProps {
  plan: Plan
  /** Draw only this alternative, with numbered stops. Null draws all of them. */
  focusedId: string | null
  dayIndex?: number
  /** Hover and click lines (the results list). Off when the plan is just in the background. */
  interactive: boolean
  /** Zoom to the routes whenever what is drawn changes. */
  fit: boolean
  /** Number and name the places of the open or hovered route. Off when it would clutter. */
  markers: boolean
  onSelect?: (id: string) => void
  /** The open route's place whose card is showing. */
  selectedPlaceId?: string | null
  /** Click a place's marker on the open route. Without it the markers only label. */
  onPlaceClick?: (id: string, position: LngLat) => void
}

function daysOf(alt: Alternative, dayIndex: number | null): Day[] {
  return dayIndex === null ? alt.days : alt.days.slice(dayIndex, dayIndex + 1)
}

/** Every point the drawn routes pass through: what "centre the map" frames. */
export function planCoordinates(plan: Plan, focusedId: string | null, dayIndex = 0): LngLat[] {
  const focused = plan.alternatives.find((a) => a.id === focusedId)
  const drawn = focused ? [focused] : plan.alternatives
  return drawn.flatMap((alt) =>
    daysOf(alt, focused ? dayIndex : null).flatMap((day) =>
      day.hops.flatMap((hop) => hop.legs.flatMap((leg) => leg.path)),
    ),
  )
}

function linesOf(alternatives: Alternative[], dayIndex: number | null, theme: 'light' | 'dark') {
  const lines: FeatureCollection<LineString> = { type: 'FeatureCollection', features: [] }
  for (const alt of alternatives) {
    const color = routeColor(alt.number - 1, theme)
    for (const day of daysOf(alt, dayIndex)) {
      for (const hop of day.hops) {
        for (const leg of hop.legs) {
          if (leg.path.length < 2) continue
          lines.features.push({
            type: 'Feature',
            geometry: { type: 'LineString', coordinates: leg.path },
            properties: { alt: alt.id, color, kind: leg.estimated ? 'estimate' : leg.mode },
          })
        }
      }
    }
  }
  return lines
}

/** A numbered place on the map, with its name beside it. Lit up while hovered or open. */
function PlaceMarker({
  id,
  position,
  number,
  name,
  color,
  lit,
  onClick,
}: {
  id: string
  position: LngLat
  number: number
  name: string
  color: string
  lit: boolean
  onClick?: (id: string, position: LngLat) => void
}) {
  const setHover = useStopHover((s) => s.set)
  const clearHover = useStopHover((s) => s.clear)
  const content = (
    <>
      <span
        className={cn(
          'grid size-7 place-items-center rounded-full border-2 border-panel text-[13px] font-semibold text-on-color transition-transform',
          lit && 'scale-[1.2] shadow-[0_0_0_2px_var(--foreground)]',
        )}
        style={{ background: color }}
      >
        {number}
      </span>
      {/* Capped to the room fitToCoordinates leaves on the right, so long names never spill off the map. */}
      <span
        className={cn(
          'absolute top-1/2 left-[calc(100%+6px)] max-w-44 -translate-y-1/2 truncate rounded-badge border bg-overlay px-2.5 py-[5px] text-[12.5px] font-medium text-foreground',
          lit ? 'border-foreground/40' : 'border-edge',
        )}
      >
        {name}
      </span>
    </>
  )
  return (
    <Marker
      longitude={position[0]}
      latitude={position[1]}
      style={{ pointerEvents: onClick ? 'auto' : 'none', zIndex: lit ? 2 : 1 }}
    >
      {onClick ? (
        <button
          type="button"
          aria-label={`${number}. ${name}`}
          className="relative block cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-ring"
          onClick={() => {
            // The map flies off from under the cursor, which then never "leaves" the marker.
            clearHover('map')
            onClick(id, position)
          }}
          onMouseEnter={() => setHover(id, 'map')}
          onMouseLeave={() => clearHover('map')}
        >
          {content}
        </button>
      ) : (
        <span className="relative block">{content}</span>
      )}
    </Marker>
  )
}

/**
 * All alternatives as coloured lines over a dark casing (or one, focused). The route that is
 * open, or hovered in the list, gets numbered, named markers on its places.
 *
 * Hover is a style change, not a redraw: the hovered ids go into paint expressions, and the
 * line data itself only changes when the plan does.
 */
export function RouteLayers({
  plan,
  focusedId,
  dayIndex = 0,
  interactive,
  fit,
  markers,
  onSelect,
  selectedPlaceId = null,
  onPlaceClick,
}: RouteLayersProps) {
  const theme = useTheme()
  const { current: mapRef } = useMap()
  const hoveredIds = useHover((s) => s.ids)
  const hoverSource = useHover((s) => s.source)
  const setHover = useHover((s) => s.set)
  const clearHover = useHover((s) => s.clear)
  const hoveredPlaceId = useStopHover((s) => s.id)

  const focused = plan.alternatives.find((a) => a.id === focusedId)
  const drawn = useMemo(() => (focused ? [focused] : plan.alternatives), [focused, plan])
  const lines = useMemo(
    () => linesOf(drawn, focused ? dayIndex : null, theme),
    [drawn, focused, dayIndex, theme],
  )

  // Zoom to what is drawn when it changes (but not when only the theme does), and again if
  // the map's box changes size meanwhile, e.g. the side panel appearing after Explore.
  useEffect(() => {
    if (!fit || !mapRef) return
    const coordinates = planCoordinates(plan, focused?.id ?? null, dayIndex)
    fitToCoordinates(mapRef, coordinates)
    const refit = () => fitToCoordinates(mapRef, coordinates, false)
    mapRef.on('resize', refit)
    return () => {
      mapRef.off('resize', refit)
    }
  }, [fit, mapRef, plan, focused, dayIndex])

  // Hover and click on lines, with a forgiving hit box so overlapping routes light up together.
  useEffect(() => {
    const map = mapRef?.getMap()
    if (!map || !interactive) return
    const hitIds = (point: { x: number; y: number }) => {
      const layers = LINE_LAYERS.filter((id) => map.getLayer(id))
      const box: [[number, number], [number, number]] = [
        [point.x - HIT_RADIUS_PX, point.y - HIT_RADIUS_PX],
        [point.x + HIT_RADIUS_PX, point.y + HIT_RADIUS_PX],
      ]
      const hits = map.queryRenderedFeatures(box, { layers })
      return [...new Set(hits.map((f) => f.properties?.alt as string))]
    }
    const onMove = (event: { point: { x: number; y: number } }) => {
      const ids = hitIds(event.point)
      map.getCanvas().style.cursor = ids.length > 0 ? 'pointer' : ''
      const current = useHover.getState()
      if (ids.length === 0) {
        if (current.source === 'map') clearHover()
      } else if (ids.join() !== current.ids.join()) {
        setHover(ids, 'map')
      }
    }
    const onClick = (event: { point: { x: number; y: number } }) => {
      const [id] = hitIds(event.point)
      if (id) onSelect?.(id)
    }
    const onLeave = () => {
      if (useHover.getState().source === 'map') clearHover()
    }
    map.on('mousemove', onMove)
    map.on('click', onClick)
    map.getCanvas().addEventListener('mouseleave', onLeave)
    return () => {
      map.off('mousemove', onMove)
      map.off('click', onClick)
      map.getCanvas().removeEventListener('mouseleave', onLeave)
      map.getCanvas().style.cursor = ''
    }
  }, [mapRef, interactive, onSelect, setHover, clearHover])

  const anyHovered = hoveredIds.length > 0 && !focused
  const isHovered: ExpressionSpecification = ['in', ['get', 'alt'], ['literal', hoveredIds]]
  const pick = (on: number, off: number): ExpressionSpecification | number =>
    anyHovered ? ['case', isHovered, on, off] : on
  const opacity = pick(1, FADED_OPACITY)
  const width = pick(LINE_WIDTH_PX, FADED_LINE_WIDTH_PX)
  const casingWidth = pick(CASING_WIDTH_PX, FADED_CASING_WIDTH_PX)
  const sortKey = pick(1, 0)
  const round = { 'line-cap': 'round', 'line-join': 'round', 'line-sort-key': sortKey } as const
  const ink = MAP_INK[theme]

  // Markers for the open route, or the one hovered in the list (not on the map: markers there
  // would sit under the cursor and fight the hover).
  const hoveredInList =
    hoverSource === 'list' && hoveredIds.length === 1
      ? plan.alternatives.find((a) => a.id === hoveredIds[0])
      : undefined
  const marked = markers ? (focused ?? hoveredInList) : undefined
  const markedDay = marked?.days[focused ? dayIndex : 0]
  const markedColor = marked ? routeColor(marked.number - 1, theme) : ''

  return (
    <>
      <Source id="plan-lines" type="geojson" data={lines}>
        <Layer
          id={CASING}
          type="line"
          layout={round}
          paint={{ 'line-color': ink.halo, 'line-width': casingWidth, 'line-opacity': opacity }}
        />
        <Layer
          id={WALK}
          type="line"
          filter={['==', ['get', 'kind'], 'walk']}
          layout={round}
          paint={{
            'line-color': ['get', 'color'],
            'line-width': width,
            'line-opacity': opacity,
            'line-dasharray': [1, 2],
          }}
        />
        <Layer
          id={RIDE}
          type="line"
          filter={['==', ['get', 'kind'], 'ride']}
          layout={round}
          paint={{ 'line-color': ['get', 'color'], 'line-width': width, 'line-opacity': opacity }}
        />
        <Layer
          id={ESTIMATE}
          type="line"
          filter={['==', ['get', 'kind'], 'estimate']}
          layout={round}
          paint={{
            'line-color': ink.estimate,
            'line-width': width,
            'line-opacity': opacity,
            'line-dasharray': [0, 2],
          }}
        />
      </Source>
      {markedDay?.stops.map((stop) =>
        stop.kind === 'place' && stop.position && stop.number !== null ? (
          <PlaceMarker
            key={`${marked?.id}-${stop.id}-${stop.number}`}
            id={stop.id}
            position={stop.position}
            number={stop.number}
            name={stop.name}
            color={markedColor}
            lit={
              focused !== undefined && (stop.id === hoveredPlaceId || stop.id === selectedPlaceId)
            }
            onClick={focused ? onPlaceClick : undefined}
          />
        ) : null,
      )}
    </>
  )
}
