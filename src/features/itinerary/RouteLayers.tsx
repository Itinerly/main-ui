import type { Map as MapLibreMap } from 'maplibre-gl'
import { useEffect, useEffectEvent, useMemo, useRef } from 'react'
import { useMap } from 'react-map-gl/maplibre'
import {
  centreOn,
  fitToCoordinates,
  hasRoomForNames,
  isOnMarker,
  type LngLat,
  type ScreenPoint,
  useMapClicks,
} from '@/features/map'
import { routeColor } from '@/shared/lib/colors'
import { useTheme } from '@/shared/lib/theme'
import {
  justClicked,
  litRoute,
  stopKey,
  useRouteInView,
  useStopInView,
  viewedRoute,
} from './inView'
import { type Alternative, onDay, type Plan, planCoordinates } from './model'
import { PlaceMarker } from './PlaceMarker'
import { pickedDay } from './pickedDay'
import { RouteLetters } from './RouteLetters'
import { HIT_RADIUS_PX, linesAt, RouteLines } from './RouteLines'
import { dayColors } from './useRouteColor'

/**
 * A double click on a place or a route opens it, and must not zoom in as well. Off from the press,
 * as by the time of the double click it would also stop the map on its way there.
 */
function useDoubleClickOpens(enabled: boolean, what: 'places' | 'routes') {
  const { current: mapRef } = useMap()
  useEffect(() => {
    const map = mapRef?.getMap()
    if (!map || !enabled) return
    const onPress = (event: { point: ScreenPoint; originalEvent: Event }) => {
      const opens =
        justClicked() ||
        isOnMarker(event) ||
        (what === 'routes' && linesAt(map, event.point, HIT_RADIUS_PX).length > 0)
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
  }, [mapRef, enabled, what])
}

interface ComparedRoutesProps {
  plan: Plan
  /** The only day to draw, or null for all of them. */
  day: number | null
  /**
   * The route in view is lit up, and clicking a line brings its route into view, or opens it once
   * it is. Off when the plan is just in the background.
   */
  interactive: boolean
  onSelect: (id: string) => void
}

/**
 * Several routes, for the results list. The one in view has its places numbered, the others their
 * letter.
 */
function ComparedRoutes({ plan, day, interactive, onSelect }: ComparedRoutesProps) {
  const theme = useTheme()
  const { current: map } = useMap()
  const litId = useRouteInView((s) => litRoute(s, plan))
  const pickedId = useRouteInView((s) => viewedRoute(s, plan))
  const view = useRouteInView((s) => s.view)

  // The map frames the route in view, and all of them at the top of the list.
  const points = useMemo(() => planCoordinates(plan, pickedId, day), [plan, pickedId, day])
  useEffect(() => {
    if (!map) return
    fitToCoordinates(map, points)
    const refit = () => fitToCoordinates(map, points, false)
    map.on('resize', refit)
    return () => {
      map.off('resize', refit)
    }
  }, [map, points])

  useMapClicks(interactive, {
    isOver: (map, point) => linesAt(map, point, HIT_RADIUS_PX).length > 0,
    onClick: (map, { point }) => {
      const ids = linesAt(map, point, HIT_RADIUS_PX).map((line) => line.alt)
      const [top] = ids
      // The lit one wins where others run along it.
      if (litId && ids.includes(litId)) onSelect(litId)
      else if (top) view(plan, top, 'click')
    },
  })
  useDoubleClickOpens(interactive, 'routes')

  if (!interactive) return null
  const lit = plan.alternatives.find(({ id }) => id === litId)
  // Places are numbered from 1 every day, so several days at once go without.
  const [shown, another] = lit ? onDay(lit, day).days : []
  const numbered = lit && shown && !another ? { route: lit, stops: shown.stops } : null
  return (
    <>
      <RouteLetters plan={plan} day={day} numberedId={numbered?.route.id ?? null} />
      {numbered?.stops.map(
        ({ id, position, number, name }) =>
          position &&
          number !== null && (
            <PlaceMarker
              key={`${numbered.route.id}-${id}`}
              position={position}
              number={number}
              name={name}
              color={routeColor(numbered.route.number - 1, theme)}
            />
          ),
      )}
    </>
  )
}

interface OpenRouteProps {
  plan: Plan
  route: Alternative
  /** The day that is open, with numbered places. The other days' are dots. */
  openDay: number
  /** The place whose card is showing. */
  selectedPlaceId: string | null
  /**
   * Click the marker of the place in view. Any other's is brought into view first. Without it the
   * markers only label.
   */
  onPlaceOpen?: (id: string, position: LngLat) => void
  /** Click the line of another day. */
  onDayClick?: (day: number) => void
  /** Click the map anywhere else: not on another day's line, nor on a marker. */
  onEmptyClick?: () => void
}

/** One route, whole, with a marker on each of its places. */
function OpenRoute({
  plan,
  route,
  openDay,
  selectedPlaceId,
  onPlaceOpen,
  onDayClick,
  onEmptyClick,
}: OpenRouteProps) {
  const theme = useTheme()
  const { current: map } = useMap()
  const stopInView = useStopInView((s) => s.key)
  const viewStop = useStopInView((s) => s.view)
  const openStops = route.days[openDay]?.stops ?? []
  // Where the stop in view is. An open card has its own place on the map (see `flyToPlace`).
  const spot =
    (!selectedPlaceId && openStops.find((stop) => stopKey(stop) === stopInView)?.position) || null

  // All of it, so opening another day does not move the map.
  const points = useMemo(() => planCoordinates(plan, route.id, null), [plan, route.id])
  const refit = useEffectEvent(() => {
    if (!map) return
    if (spot) centreOn(map, spot)
    else fitToCoordinates(map, points, false)
  })
  useEffect(() => {
    if (!map) return
    fitToCoordinates(map, points)
    const onResize = () => refit()
    map.on('resize', onResize)
    return () => {
      map.off('resize', onResize)
    }
  }, [map, points])

  // The map centres on the stop in view, and frames the whole route again back at the top.
  const wasAtStop = useRef(false)
  useEffect(() => {
    if (!map) return
    if (selectedPlaceId) {
      // The map has gone to it already, for its card.
      wasAtStop.current = true
      return
    }
    if (!spot && !wasAtStop.current) return
    wasAtStop.current = spot !== null
    if (spot) centreOn(map, spot)
    else fitToCoordinates(map, points)
  }, [map, spot, points, selectedPlaceId])

  const dayAt = (map: MapLibreMap, point: ScreenPoint) => {
    const daysWithin = (radiusPx: number) => linesAt(map, point, radiusPx).map((line) => line.day)
    return pickedDay(daysWithin(1), daysWithin(HIT_RADIUS_PX), openDay)
  }
  // One handler for the lines and for everywhere else, so that a click never does both.
  useMapClicks(onDayClick !== undefined, {
    isOver: (map, point) => dayAt(map, point) !== null,
    onClick: (map, event) => {
      if (isOnMarker(event)) return
      const picked = dayAt(map, event.point)
      if (picked !== null) onDayClick?.(picked)
      else onEmptyClick?.()
    },
  })
  useDoubleClickOpens(onPlaceOpen !== undefined, 'places')

  const litKey = selectedPlaceId ?? stopInView
  const clickPlace = (id: string, position: LngLat, day: number) => {
    if (id === litKey) {
      viewStop(id, 'open')
      onPlaceOpen?.(id, position)
      return
    }
    if (day !== openDay) onDayClick?.(day)
    else if (selectedPlaceId) onEmptyClick?.()
    viewStop(id, 'click')
  }

  const colors = dayColors(route, openDay, theme)
  const openIds = new Set(openStops.map((stop) => stop.id))
  // At a whole trip's zoom, or on a narrow map, the names would cover each other.
  const named = route.days.length === 1 && map !== undefined && hasRoomForNames(map)
  return route.days.map(({ stops }, day) =>
    stops.map(({ id, kind, position, number, name }) => {
      // A place on several days is marked once, for the open day if it can be.
      if (kind !== 'place' || !position || (day !== openDay && openIds.has(id))) return null
      return (
        <PlaceMarker
          // biome-ignore lint/suspicious/noArrayIndexKey: a day is its index
          key={`${route.id}-${day}-${id}`}
          position={position}
          number={day === openDay ? number : null}
          name={name}
          color={colors[day] as string}
          named={named}
          lit={id === litKey}
          onClick={onPlaceOpen && (() => clickPlace(id, position, day))}
        />
      )
    }),
  )
}

interface RouteLayersProps
  extends ComparedRoutesProps,
    Omit<OpenRouteProps, 'route' | 'openDay' | 'plan'> {
  /** The open route, or null to compare all of them. */
  focusedId: string | null
}

/**
 * A plan on the map: its routes to compare, or the one that is open. The lines are one element for
 * both, so that they stay on the map from the list to a route and back.
 */
export function RouteLayers({
  plan,
  focusedId,
  day,
  interactive,
  onSelect,
  ...openRoute
}: RouteLayersProps) {
  const litId = useRouteInView((s) => (interactive ? litRoute(s, plan) : null))
  const route = plan.alternatives.find(({ id }) => id === focusedId)
  const routes = useMemo(() => (route ? [route] : plan.alternatives), [route, plan])
  const openDay = route ? (day ?? 0) : null
  return (
    <>
      <RouteLines routes={routes} day={route ? null : day} litId={litId} openDay={openDay} />
      {route && openDay !== null ? (
        <OpenRoute plan={plan} route={route} openDay={openDay} {...openRoute} />
      ) : (
        <ComparedRoutes plan={plan} day={day} interactive={interactive} onSelect={onSelect} />
      )}
    </>
  )
}
