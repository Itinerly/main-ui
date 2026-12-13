import type { FeatureCollection, LineString } from 'geojson'
import type {
  DataDrivenPropertyValueSpecification,
  ExpressionSpecification,
  Map as MapLibreMap,
} from 'maplibre-gl'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Layer, Marker, Source, useMap } from 'react-map-gl/maplibre'
import { centreOn, fitToCoordinates, hasRoomForNames, type LngLat } from '@/features/map'
import { MAP_INK, otherDayColor, routeColor, type Theme } from '@/shared/lib/colors'
import { useTheme } from '@/shared/lib/theme'
import { cn } from '@/shared/lib/utils'
import {
  justClicked,
  litRoute,
  stopKey,
  useRouteInView,
  useStopInView,
  viewedRoute,
} from './inView'
import { type Alternative, onDay, type Plan } from './model'
import { pickedDay } from './pickedDay'
import { RouteLetters } from './RouteLetters'
import { dayColors } from './useRouteColor'

const SOURCE = 'plan-lines'
/** The layers of the routes, or of the open day of an open one, and of its other days. */
const FRONT = 'plan'
const BEHIND = 'plan-behind'
const LINE_LAYERS = [FRONT, BEHIND].flatMap((id) => [`${id}-ride`, `${id}-walk`, `${id}-estimate`])
/** How close the cursor must be to a line to count as hovering it. */
const HIT_RADIUS_PX = 12
const LINE_WIDTH_PX = 4.5
const FADED_LINE_WIDTH_PX = 3.5
/** A wider line in the ground's colour under each route, so it reads on any street. */
const CASING_WIDTH_PX = 9
const FADED_CASING_WIDTH_PX = 7
const FADED_OPACITY = 0.5

interface RouteLayersProps {
  plan: Plan
  /** Draw only this alternative, with numbered stops. Null draws all of them. */
  focusedId: string | null
  /**
   * On an open route, the day that is open: the other days are drawn too, in grey. Over several
   * routes, the only day to draw, or null for all of them.
   */
  day: number | null
  /**
   * Compare the routes (the results list): the one in view is lit up, and clicking a line brings
   * its route into view, or opens it once it is. Off when the plan is just in the background.
   */
  interactive: boolean
  onSelect?: (id: string) => void
  /** The open route's place whose card is showing. */
  selectedPlaceId?: string | null
  /**
   * Click the marker of the open route's place in view. Any other's is brought into view first.
   * Without it the markers only label.
   */
  onPlaceOpen?: (id: string, position: LngLat) => void
  /** Click the line of another day of the open route. */
  onDayClick?: (day: number) => void
  /** Click the map of the open route anywhere else: not on another day's line, nor on a marker. */
  onEmptyClick?: () => void
}

interface ScreenPoint {
  x: number
  y: number
}

const onMarker = ({ originalEvent: { target } }: { originalEvent: Event }) =>
  target instanceof Element && target.closest('.maplibregl-marker') !== null

/** The drawn lines within `radiusPx` of a point on the map, topmost first. */
function linesAt(map: MapLibreMap, { x, y }: ScreenPoint, radiusPx: number) {
  return map.queryRenderedFeatures(
    [
      [x - radiusPx, y - radiusPx],
      [x + radiusPx, y + radiusPx],
    ],
    { layers: LINE_LAYERS.filter((id) => map.getLayer(id)) },
  )
}

/** Every point a route passes through, or all of them (null), on one day or on every day (null). */
export function planCoordinates(plan: Plan, routeId: string | null, day: number | null): LngLat[] {
  const route = plan.alternatives.find((a) => a.id === routeId)
  return (route ? [route] : plan.alternatives).flatMap((alt) =>
    onDay(alt, day).days.flatMap(({ hops }) =>
      hops.flatMap((hop) => hop.legs.flatMap((leg) => leg.path)),
    ),
  )
}

/** The routes' lines, each in its route's colour. */
function linesOf(alternatives: Alternative[], day: number | null, theme: Theme) {
  const lines: FeatureCollection<LineString> = { type: 'FeatureCollection', features: [] }
  for (const alt of alternatives) {
    const color = routeColor(alt.number - 1, theme)
    for (const [i, { hops }] of alt.days.entries()) {
      if (day !== null && day !== i) continue
      for (const hop of hops) {
        for (const leg of hop.legs) {
          if (leg.path.length < 2) continue
          lines.features.push({
            type: 'Feature',
            geometry: { type: 'LineString', coordinates: leg.path },
            properties: { alt: alt.id, day: i, color, kind: leg.estimated ? 'estimate' : leg.mode },
          })
        }
      }
    }
  }
  return lines
}

interface LineLayersProps {
  id: string
  /** Which lines to draw. */
  filter: ExpressionSpecification | boolean
  color: ExpressionSpecification | string
  estimateColor: DataDrivenPropertyValueSpecification<string>
  casingColor: string
  opacity: ExpressionSpecification | number
  width: ExpressionSpecification | number
  casingWidth: ExpressionSpecification | number
  /** Lines with a higher key are drawn over the others. */
  sortKey: ExpressionSpecification | number
}

/** Lines over their casing: dashed for walks, solid for rides, dotted where estimated. */
function LineLayers({
  id,
  filter,
  color,
  estimateColor,
  casingColor,
  opacity,
  width,
  casingWidth,
  sortKey,
}: LineLayersProps) {
  const round = { 'line-cap': 'round', 'line-join': 'round', 'line-sort-key': sortKey } as const
  const line = { 'line-color': color, 'line-width': width, 'line-opacity': opacity }
  const ofKind = (kind: string): ExpressionSpecification => [
    'all',
    filter,
    ['==', ['get', 'kind'], kind],
  ]
  return (
    <>
      <Layer
        id={`${id}-casing`}
        type="line"
        source={SOURCE}
        filter={filter}
        layout={round}
        paint={{ 'line-color': casingColor, 'line-width': casingWidth, 'line-opacity': opacity }}
      />
      <Layer
        id={`${id}-walk`}
        type="line"
        source={SOURCE}
        filter={ofKind('walk')}
        layout={round}
        paint={{ ...line, 'line-dasharray': [1, 2] }}
      />
      <Layer
        id={`${id}-ride`}
        type="line"
        source={SOURCE}
        filter={ofKind('ride')}
        layout={round}
        paint={line}
      />
      <Layer
        id={`${id}-estimate`}
        type="line"
        source={SOURCE}
        filter={ofKind('estimate')}
        layout={round}
        paint={{ ...line, 'line-color': estimateColor, 'line-dasharray': [0, 2] }}
      />
    </>
  )
}

/**
 * A place on the map: numbered, or only a dot on a day that is not open. Lit up, with its name,
 * while in view or open. A cursor over it only shows the name.
 */
function PlaceMarker({
  id,
  position,
  number,
  name,
  color,
  named,
  lit,
  onClick,
}: {
  id: string
  position: LngLat
  /** Null for a dot. */
  number: number | null
  name: string
  color: string
  /** Show the name all the time, not only while lit or pointed at. */
  named: boolean
  lit: boolean
  onClick?: (id: string, position: LngLat) => void
}) {
  const [pointedAt, setPointedAt] = useState(false)
  const { current: map } = useMap()
  const showsName = named || lit || pointedAt
  // A narrow map has no room left beside the route, so a name goes to the side that has more.
  const toTheLeft =
    showsName &&
    map &&
    !hasRoomForNames(map) &&
    map.project(position).x > map.getContainer().clientWidth / 2
  const content = (
    <>
      <span
        className={cn(
          'grid place-items-center rounded-full border-2 border-panel text-[13px] font-semibold text-on-color transition-transform',
          number === null ? 'size-3.5' : 'size-7',
          lit && 'scale-[1.2] shadow-[0_0_0_2px_var(--foreground)]',
        )}
        style={{ background: color }}
      >
        {number}
      </span>
      {/* Capped to the room fitToCoordinates leaves on the right, so long names never spill off the map. */}
      {showsName && (
        <span
          className={cn(
            toTheLeft ? 'right-[calc(100%+6px)]' : 'left-[calc(100%+6px)]',
            'absolute top-1/2 w-max max-w-44 -translate-y-1/2 truncate rounded-badge border bg-overlay px-2.5 py-[5px] text-[12.5px] font-medium text-foreground',
            lit ? 'border-foreground/40' : 'border-edge',
          )}
        >
          {name}
        </span>
      )}
    </>
  )
  return (
    <Marker
      longitude={position[0]}
      latitude={position[1]}
      style={{
        pointerEvents: onClick ? 'auto' : 'none',
        zIndex: lit || pointedAt ? 3 : number === null ? 1 : 2,
      }}
    >
      {onClick ? (
        <button
          type="button"
          aria-label={number === null ? name : `${number}. ${name}`}
          className="relative block cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-ring"
          onClick={() => {
            // The map flies off from under the cursor, which then never "leaves" the marker.
            setPointedAt(false)
            onClick(id, position)
          }}
          onPointerEnter={(event) => setPointedAt(event.pointerType === 'mouse')}
          onPointerLeave={() => setPointedAt(false)}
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
 * open, or in view in the list, gets numbered markers on its places. All days of an
 * open trip are drawn, but only the open one in the route's full colour and with numbered places,
 * over the others, which are a tinted grey. In the list, a route without numbers has its letter.
 *
 * The route in view and the open day are style changes, not a redraw: they go into paint expressions and filters,
 * and the line data itself only changes when the plan does.
 */
export function RouteLayers({
  plan,
  focusedId,
  day,
  interactive,
  onSelect,
  selectedPlaceId = null,
  onPlaceOpen,
  onDayClick,
  onEmptyClick,
}: RouteLayersProps) {
  const theme = useTheme()
  const { current: mapRef } = useMap()
  const viewedId = useRouteInView((s) => (interactive ? litRoute(s, plan) : null))
  const pickedId = useRouteInView((s) => (interactive ? viewedRoute(s, plan) : null))
  const viewRoute = useRouteInView((s) => s.view)
  const stopInView = useStopInView((s) => s.key)
  const viewStop = useStopInView((s) => s.view)

  const focused = plan.alternatives.find((a) => a.id === focusedId)
  const drawn = useMemo(() => (focused ? [focused] : plan.alternatives), [focused, plan])
  const openDay = focused ? (day ?? 0) : null
  // All of an open route is drawn, so opening another day neither redraws it nor moves the map.
  const onlyDay = focused ? null : day
  const lines = useMemo(() => linesOf(drawn, onlyDay, theme), [drawn, onlyDay, theme])

  // Where the stop in view is. An open card has its own place on the map (see `flyToPlace`).
  const spot =
    focused && stopInView && !selectedPlaceId
      ? (focused.days[openDay ?? 0]?.stops.find((s) => stopKey(s) === stopInView)?.position ?? null)
      : null
  const latest = useRef({ spot, pickedId })
  useEffect(() => {
    latest.current = { spot, pickedId }
  })

  // Zoom to what is drawn when it changes (but not when only the theme does), or to the route in
  // view in the list, and again if the map's box changes size, unless a stop is in view.
  useEffect(() => {
    if (!mapRef) return
    const fit = (animate: boolean) => {
      const routeId = focused?.id ?? latest.current.pickedId
      fitToCoordinates(mapRef, planCoordinates(plan, routeId, onlyDay), animate)
    }
    fit(true)
    const refit = () => {
      if (latest.current.spot) centreOn(mapRef, latest.current.spot)
      else fit(false)
    }
    mapRef.on('resize', refit)
    return () => {
      mapRef.off('resize', refit)
    }
  }, [mapRef, plan, focused, onlyDay])

  // The map centres on the stop in view, and frames the whole route again back at the top.
  const wasAtStop = useRef(false)
  useEffect(() => {
    if (!mapRef || !focused) return
    if (selectedPlaceId) {
      // The map has gone to it already, for its card.
      wasAtStop.current = true
      return
    }
    if (!spot && !wasAtStop.current) return
    wasAtStop.current = spot !== null
    if (spot) centreOn(mapRef, spot)
    else fitToCoordinates(mapRef, planCoordinates(plan, focused.id, null))
  }, [mapRef, spot, focused, plan, selectedPlaceId])

  // The same in the list: the route in view, and all of them back at the top.
  const framedId = useRef(pickedId)
  useEffect(() => {
    if (!mapRef || !interactive || framedId.current === pickedId) return
    framedId.current = pickedId
    fitToCoordinates(mapRef, planCoordinates(plan, pickedId, onlyDay))
  }, [mapRef, interactive, pickedId, plan, onlyDay])

  // Click or tap a line, with a forgiving hit box, to bring its route into view, or to open the one
  // that is, which wins where others run along it.
  useEffect(() => {
    const map = mapRef?.getMap()
    if (!map || !interactive) return
    const hitIds = (point: ScreenPoint) => [
      ...new Set(linesAt(map, point, HIT_RADIUS_PX).map((f) => f.properties.alt as string)),
    ]
    const onMove = (event: { point: ScreenPoint }) => {
      map.getCanvas().style.cursor = hitIds(event.point).length > 0 ? 'pointer' : ''
    }
    const onClick = (event: { point: ScreenPoint }) => {
      const ids = hitIds(event.point)
      const [top] = ids
      const litId = litRoute(useRouteInView.getState(), plan)
      if (litId && ids.includes(litId)) onSelect?.(litId)
      else if (top) viewRoute(plan, top, 'click')
    }
    map.on('mousemove', onMove)
    map.on('click', onClick)
    return () => {
      map.off('mousemove', onMove)
      map.off('click', onClick)
      map.getCanvas().style.cursor = ''
    }
  }, [mapRef, interactive, onSelect, plan, viewRoute])

  // Click another day's line on an open trip to open that day. One handler for the line and for
  // everywhere else, so that a click never does both.
  useEffect(() => {
    const map = mapRef?.getMap()
    if (!map || !onDayClick || openDay === null) return
    const dayAt = (point: ScreenPoint) => {
      const daysWithin = (radiusPx: number) =>
        linesAt(map, point, radiusPx).map((f) => f.properties.day as number)
      return pickedDay(daysWithin(1), daysWithin(HIT_RADIUS_PX), openDay)
    }
    const onMove = (event: { point: ScreenPoint }) => {
      map.getCanvas().style.cursor = dayAt(event.point) === null ? '' : 'pointer'
    }
    const onClick = (event: { point: ScreenPoint; originalEvent: MouseEvent }) => {
      // A marker's click reaches the map too, but it is the marker's own.
      if (onMarker(event)) return
      const picked = dayAt(event.point)
      if (picked !== null) onDayClick(picked)
      else onEmptyClick?.()
    }
    map.on('mousemove', onMove)
    map.on('click', onClick)
    return () => {
      map.off('mousemove', onMove)
      map.off('click', onClick)
      map.getCanvas().style.cursor = ''
    }
  }, [mapRef, onDayClick, onEmptyClick, openDay])

  // A double click on a place or a route opens it, and must not zoom in as well. Off from the press,
  // as by the time of the double click it would also stop the map on its way there.
  useEffect(() => {
    const map = mapRef?.getMap()
    if (!map || (!interactive && !onPlaceOpen)) return
    const onPress = (event: { point: ScreenPoint; originalEvent: Event }) => {
      const opens =
        justClicked() ||
        onMarker(event) ||
        (interactive && linesAt(map, event.point, HIT_RADIUS_PX).length > 0)
      if (opens) map.doubleClickZoom.disable()
      else map.doubleClickZoom.enable()
    }
    map.on('mousedown', onPress)
    map.on('touchstart', onPress)
    return () => {
      map.off('mousedown', onPress)
      map.off('touchstart', onPress)
      map.doubleClickZoom.enable()
    }
  }, [mapRef, interactive, onPlaceOpen])

  const viewed = focused ? undefined : plan.alternatives.find((a) => a.id === viewedId)
  const isViewed: ExpressionSpecification = ['==', ['get', 'alt'], viewed?.id ?? '']
  const pick = (on: number, off: number): ExpressionSpecification | number =>
    viewed ? ['case', isViewed, on, off] : on
  const opacity = pick(1, FADED_OPACITY)
  const width = pick(LINE_WIDTH_PX, FADED_LINE_WIDTH_PX)
  const casingWidth = pick(CASING_WIDTH_PX, FADED_CASING_WIDTH_PX)
  const ink = MAP_INK[theme]

  const colors = focused && openDay !== null ? dayColors(focused, openDay, theme) : []
  const otherDay = otherDayColor(routeColor((focused?.number ?? 1) - 1, theme), theme)
  const isOpenDay: ExpressionSpecification = ['==', ['get', 'day'], openDay]

  const marked = focused ?? viewed
  const litKey = selectedPlaceId ?? stopInView
  const clickPlace = (id: string, placeDay: number, position: LngLat) => {
    if (id === litKey) {
      viewStop(id, 'open')
      onPlaceOpen?.(id, position)
      return
    }
    if (placeDay !== openDay) onDayClick?.(placeDay)
    else if (selectedPlaceId) onEmptyClick?.()
    viewStop(id, 'click')
  }
  const severalDays = onlyDay === null && (marked?.days.length ?? 0) > 1
  // Stops are numbered from 1 every day, so a whole trip only gets markers once one of its days is
  // open. A place on several days is marked once, for that day if it can be.
  const openDayIds = new Set(openDay === null ? [] : focused?.days[openDay]?.stops.map((s) => s.id))
  const markedStops =
    !marked || (severalDays && !focused)
      ? []
      : marked.days.flatMap(({ stops }, i) => {
          if (onlyDay !== null && onlyDay !== i) return []
          const highlighted = !focused || i === openDay
          return stops
            .filter((stop) => highlighted || !openDayIds.has(stop.id))
            .map((stop) => ({
              stop,
              day: i,
              highlighted,
              color: colors[i] ?? routeColor(marked.number - 1, theme),
            }))
        })

  return (
    <>
      <Source id={SOURCE} type="geojson" data={lines}>
        {/* Both are always there, if empty: a layer added later would land on top. */}
        <LineLayers
          id={BEHIND}
          filter={focused ? ['!', isOpenDay] : false}
          color={otherDay}
          estimateColor={otherDay}
          casingColor={ink.halo}
          opacity={1}
          width={LINE_WIDTH_PX}
          casingWidth={CASING_WIDTH_PX}
          sortKey={0}
        />
        <LineLayers
          id={FRONT}
          filter={focused ? isOpenDay : true}
          color={['get', 'color']}
          estimateColor={ink.estimate}
          casingColor={ink.halo}
          opacity={opacity}
          width={width}
          casingWidth={casingWidth}
          sortKey={pick(1, 0)}
        />
      </Source>
      {interactive && (
        <RouteLetters
          plan={plan}
          day={onlyDay}
          numberedId={markedStops.length > 0 ? (viewed?.id ?? null) : null}
        />
      )}
      {markedStops.map(({ stop, day: stopDay, highlighted, color }) =>
        stop.kind === 'place' && stop.position && stop.number !== null ? (
          <PlaceMarker
            key={`${marked?.id}-${stopDay}-${stop.id}`}
            id={stop.id}
            position={stop.position}
            number={highlighted ? stop.number : null}
            name={stop.name}
            color={color}
            // At a whole trip's zoom, or on a narrow map, the names would cover each other.
            named={
              focused !== undefined && !severalDays && mapRef != null && hasRoomForNames(mapRef)
            }
            lit={focused !== undefined && stop.id === litKey}
            onClick={
              focused && onPlaceOpen
                ? (id, position) => clickPlace(id, stopDay, position)
                : undefined
            }
          />
        ) : null,
      )}
    </>
  )
}
