/**
 * The app's own shape for a solved day, and the one place that converts the API's shape into
 * it. If the backend's response changes, this is usually the only file to touch.
 *
 * What it reshapes:
 * - legs come apart from the stops; here they are hops;
 * - coordinates arrive as [lat, lon]; here they are GeoJSON [lon, lat];
 * - the first and last scheduled stop are the traveller's own start and end, not places.
 */
import type { LegResponse, SolutionResponse } from '@/api'
import type { LngLat } from '@/features/map'
import { humanize } from '@/shared/lib/format'

export interface Route {
  /** Places in the order they are visited, without the start and end. */
  stops: Stop[]
  /** `hops[i]` goes from stop `i - 1` (or the start) to stop `i`; the last one goes to the end. */
  hops: Hop[]
  start: Endpoint
  end: Endpoint
  totals: Totals
  /**
   * The day has no published timetable: its times were borrowed from `routedOn`, or, when that is
   * null, it is walked. Absent when the day's own timetable was used.
   */
  timetableNotice?: { routedOn: string | null }
}

export interface Endpoint {
  position: LngLat | null
  /** ISO instant with the city's offset. */
  at: string
}

export interface Stop {
  id: string
  name: string
  /** 1-based number among the day's places. */
  number: number
  position: LngLat | null
  /** When the visit starts: after any wait for the place to open. */
  arrival: string
  departure: string
  visitMinutes: number
  /** Time spent there before it opens; routes saved before this was kept have none. */
  waitMinutes?: number
}

export interface Hop {
  legs: Leg[]
  minutes: number
  meters: number
}

export interface Leg {
  mode: 'walk' | 'ride'
  /** "Tram", "Bus"…; null for walking. */
  vehicle: string | null
  /** "4", "N12": what the vehicle is called; null for walking. */
  line: string | null
  minutes: number
  meters: number
  path: LngLat[]
}

interface Totals {
  /** From leaving the start to reaching the end. */
  minutes: number
  walkingMinutes: number
  meters: number
}

const VEHICLES: Record<string, string> = {
  BUS: 'Bus',
  TROLLEYBUS: 'Trolleybus',
  TRAM: 'Tram',
  SUBWAY: 'Metro',
  METRO: 'Metro',
  RAIL: 'Train',
  FERRY: 'Ferry',
  CABLE_CAR: 'Cable car',
  FUNICULAR: 'Funicular',
}

function vehicleLabel(mode: string): string {
  return VEHICLES[mode.toUpperCase()] ?? humanize(mode)
}

/**
 * The backend's `[lat, lon]` points as GeoJSON `[lon, lat]`. They arrive typed as plain
 * `number[]`, so a point that is not exactly two finite numbers is dropped, not drawn.
 */
export function toPath(geometry: number[][] | null | undefined): LngLat[] {
  const path: LngLat[] = []
  for (const point of geometry ?? []) {
    const [lat, lon] = point
    if (point.length === 2 && Number.isFinite(lat) && Number.isFinite(lon)) {
      path.push([lon as number, lat as number])
    }
  }
  return path
}

function toLeg(raw: LegResponse): Leg {
  const ride = raw.is_transit
  return {
    mode: ride ? 'ride' : 'walk',
    vehicle: ride ? vehicleLabel(raw.vehicle_mode ?? raw.transit_mode) : null,
    line: ride ? (raw.route_name ?? raw.route_long_name ?? null) : null,
    minutes: raw.travel_time_minutes,
    meters: raw.distance_meters,
    path: toPath(raw.geometry),
  }
}

const positionOf = (stop: { lat?: number | null; lon?: number | null }): LngLat | null =>
  stop.lat != null && stop.lon != null ? [stop.lon, stop.lat] : null

/** `arrival` moved past the wait, as ISO. The same instant in UTC: clocks are shown in the city's zone. */
const visitStart = (arrival: string, waitMinutes: number) =>
  waitMinutes > 0 ? new Date(Date.parse(arrival) + waitMinutes * 60_000).toISOString() : arrival

/** Convert one solved day (`POST /solver/itinerary`) into a Route. */
export function toRoute(raw: SolutionResponse): Route | null {
  const [first, ...rest] = raw.schedule
  const last = rest.pop()
  if (!first || !last) return null

  const stops: Stop[] = rest.map((s, i) => ({
    id: s.node_id,
    name: s.name,
    number: i + 1,
    position: positionOf(s),
    arrival: visitStart(s.arrival_time, s.wait_minutes ?? 0),
    departure: s.departure_time,
    visitMinutes: s.visit_duration_minutes,
    waitMinutes: s.wait_minutes ?? 0,
  }))
  const hops: Hop[] = raw.schedule.slice(0, -1).map((_, i) => {
    const legs = (raw.legs[i] ?? []).map(toLeg)
    return {
      legs,
      minutes: legs.reduce((sum, leg) => sum + leg.minutes, 0),
      meters: legs.reduce((sum, leg) => sum + leg.meters, 0),
    }
  })

  return {
    stops,
    hops,
    start: { position: positionOf(first), at: first.departure_time },
    end: { position: positionOf(last), at: last.arrival_time },
    totals: {
      minutes: Math.max(
        0,
        (Date.parse(last.arrival_time) - Date.parse(first.departure_time)) / 60_000,
      ),
      walkingMinutes: raw.total_walking_time_minutes,
      meters: hops.reduce((sum, hop) => sum + hop.meters, 0),
    },
    ...(raw.timetable_notice && {
      timetableNotice: { routedOn: raw.timetable_notice.routed_on },
    }),
  }
}

/** Convert the backend's alternatives, best first, dropping any that has no day in it. */
export function toRoutes(solutions: SolutionResponse[]): Route[] {
  return solutions.flatMap((solution) => toRoute(solution) ?? [])
}

/** Every point a route passes through, for fitting the map to it. */
export function routeCoordinates(route: Route): LngLat[] {
  const points = route.hops.flatMap((hop) => hop.legs.flatMap((leg) => leg.path))
  const pins = [route.start.position, ...route.stops.map((s) => s.position), route.end.position]
  return [...points, ...pins.filter((p): p is LngLat => p !== null)]
}

/**
 * The line of each hop: the routed path, and a straight line across any hop the backend gave no
 * path for, so that the route never has a gap.
 */
export function hopLines(route: Route): LngLat[][] {
  const points = [route.start.position, ...route.stops.map((s) => s.position), route.end.position]
  return route.hops.map((hop, i) => {
    const path = hop.legs.flatMap((leg) => leg.path)
    return path.length > 1 ? path : [points[i], points[i + 1]].filter((p): p is LngLat => !!p)
  })
}

/** The line a route draws on the map, hop by hop. */
export const routeLine = (route: Route): LngLat[] => hopLines(route).flat()
