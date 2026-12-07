import type { FeatureCollection, LineString, Point } from 'geojson'
import type { ExpressionSpecification } from 'maplibre-gl'
import { useEffect, useMemo } from 'react'
import { Layer, Source, useMap } from 'react-map-gl/maplibre'
import { fitToCoordinates, type LngLat } from '@/features/map'
import { MAP_INK, routeColor } from '@/shared/lib/colors'
import { useResolvedTheme } from '@/shared/lib/theme'
import { useHover } from './hover'
import type { Alternative, Plan } from './model'

const RIDE = 'plan-ride'
const WALK = 'plan-walk'
const ESTIMATE = 'plan-estimate'
const LINE_LAYERS = [RIDE, WALK, ESTIMATE]
/** How close the cursor must be to a line to count as hovering it. */
const HIT_RADIUS_PX = 12

interface RouteLayersProps {
  plan: Plan
  /** Draw only this alternative, with numbered stops. Null draws all of them. */
  focusedId: string | null
  dayIndex?: number
  /** Hover and click lines (the results list). Off when the plan is just in the background. */
  interactive: boolean
  /** Zoom to the routes whenever what is drawn changes. */
  fit: boolean
  onSelect?: (id: string) => void
}

function linesOf(alternatives: Alternative[], dayIndex: number | null, theme: 'light' | 'dark') {
  const lines: FeatureCollection<LineString> = { type: 'FeatureCollection', features: [] }
  for (const alt of alternatives) {
    const color = routeColor(alt.number - 1, theme)
    const days = dayIndex === null ? alt.days : alt.days.slice(dayIndex, dayIndex + 1)
    for (const day of days) {
      for (const hop of day.hops) {
        for (const leg of hop.legs) {
          if (leg.path.length < 2) continue
          lines.features.push({
            type: 'Feature',
            geometry: { type: 'LineString', coordinates: leg.path },
            properties: {
              alt: alt.id,
              color,
              kind: leg.estimated ? 'estimate' : leg.mode,
            },
          })
        }
      }
    }
  }
  return lines
}

function stopsOf(alt: Alternative | undefined, dayIndex: number, theme: 'light' | 'dark') {
  const points: FeatureCollection<Point> = { type: 'FeatureCollection', features: [] }
  const day = alt?.days[dayIndex]
  if (!alt || !day) return points
  const color = routeColor(alt.number - 1, theme)
  for (const stop of day.stops) {
    // The end is usually the start; draw the start pin once.
    if (!stop.position || stop.kind === 'end') continue
    points.features.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: stop.position },
      properties: {
        label: stop.number === null ? '' : String(stop.number),
        kind: stop.kind,
        color,
      },
    })
  }
  return points
}

/**
 * All alternatives as coloured lines (or one, focused, with numbered stops).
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
  onSelect,
}: RouteLayersProps) {
  const theme = useResolvedTheme()
  const { current: mapRef } = useMap()
  const hoveredIds = useHover((s) => s.ids)
  const setHover = useHover((s) => s.set)
  const clearHover = useHover((s) => s.clear)

  const focused = plan.alternatives.find((a) => a.id === focusedId)
  const drawn = useMemo(() => (focused ? [focused] : plan.alternatives), [focused, plan])
  const lines = useMemo(
    () => linesOf(drawn, focused ? dayIndex : null, theme),
    [drawn, focused, dayIndex, theme],
  )
  const stops = useMemo(() => stopsOf(focused, dayIndex, theme), [focused, dayIndex, theme])

  // Zoom to what is drawn when it changes (but not when only the theme does), and again if
  // the map's box changes size meanwhile, e.g. the side panel appearing after Explore.
  useEffect(() => {
    if (!fit || !mapRef) return
    const coordinates: LngLat[] = drawn.flatMap((alt) =>
      (focused ? alt.days.slice(dayIndex, dayIndex + 1) : alt.days).flatMap((day) =>
        day.hops.flatMap((hop) => hop.legs.flatMap((leg) => leg.path)),
      ),
    )
    fitToCoordinates(mapRef, coordinates)
    const refit = () => fitToCoordinates(mapRef, coordinates, false)
    mapRef.on('resize', refit)
    return () => {
      mapRef.off('resize', refit)
    }
  }, [fit, mapRef, drawn, focused, dayIndex])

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
  const opacity: ExpressionSpecification | number = anyHovered ? ['case', isHovered, 1, 0.25] : 0.85
  const width = (base: number): ExpressionSpecification | number =>
    anyHovered ? ['case', isHovered, base + 2, base - 1] : base
  const sortKey: ExpressionSpecification | number = anyHovered ? ['case', isHovered, 1, 0] : 0

  return (
    <>
      <Source id="plan-lines" type="geojson" data={lines}>
        <Layer
          id={WALK}
          type="line"
          filter={['==', ['get', 'kind'], 'walk']}
          layout={{ 'line-cap': 'round', 'line-join': 'round', 'line-sort-key': sortKey }}
          paint={{
            'line-color': ['get', 'color'],
            'line-width': width(4),
            'line-opacity': opacity,
            'line-dasharray': [0, 2],
          }}
        />
        <Layer
          id={ESTIMATE}
          type="line"
          filter={['==', ['get', 'kind'], 'estimate']}
          layout={{ 'line-sort-key': sortKey }}
          paint={{
            'line-color': ['get', 'color'],
            'line-width': width(3),
            'line-opacity': opacity,
            'line-dasharray': [2, 2],
          }}
        />
        <Layer
          id={RIDE}
          type="line"
          filter={['==', ['get', 'kind'], 'ride']}
          layout={{ 'line-cap': 'round', 'line-join': 'round', 'line-sort-key': sortKey }}
          paint={{
            'line-color': ['get', 'color'],
            'line-width': width(5),
            'line-opacity': opacity,
          }}
        />
      </Source>
      <Source id="plan-stops" type="geojson" data={stops}>
        <Layer
          id="plan-stops-circle"
          type="circle"
          paint={{
            'circle-radius': ['case', ['==', ['get', 'kind'], 'start'], 8, 11],
            'circle-color': [
              'case',
              ['==', ['get', 'kind'], 'start'],
              MAP_INK[theme].heading,
              ['get', 'color'],
            ],
            'circle-stroke-color': MAP_INK[theme].halo,
            'circle-stroke-width': 2,
          }}
        />
        <Layer
          id="plan-stops-label"
          type="symbol"
          layout={{
            'text-field': ['get', 'label'],
            'text-font': ['Noto Sans Bold'],
            'text-size': 12,
            'text-allow-overlap': true,
          }}
          paint={{ 'text-color': MAP_INK[theme].onRoute }}
        />
      </Source>
    </>
  )
}
