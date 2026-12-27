/**
 * A stand-in for the backend's solver, for the mock only. It does not optimise anything: it
 * walks greedily through the places, one way of choosing the next stop for each alternative, and
 * times the hops from straight-line distances. It keeps to the request (the day's window, the
 * start, the interests, walking or transit) and answers in the contract's shape.
 *
 * Routes and times here are NOT what the real solver returns. Use it to see the screens work,
 * not to judge plans.
 */
import type { ItineraryRequest, LegResponse, Poi, SolutionResponse } from '../src/api/types.ts'

type Point = { lat: number; lon: number }

const EARTH_METERS = 6_371_000
const WALK_METERS_PER_MINUTE = 80
/** Roads are not straight lines. */
const DETOUR = 1.3
const RIDE_METERS_PER_MINUTE = 300
const RIDE_WAIT_MINUTES = 4
/** Under this a hop is walked even when the traveller takes transit. */
const MIN_RIDE_METERS = 1500

function haversine(a: Point, b: Point): number {
  const rad = (d: number) => (d * Math.PI) / 180
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2
  return 2 * EARTH_METERS * Math.asin(Math.sqrt(h))
}

/** An `Offset` for ISO strings, as the backend writes them: the request's own. */
function offsetOf(iso: string): string {
  return iso.match(/[+-]\d{2}:\d{2}$/)?.[0] ?? 'Z'
}

function isoAt(instant: number, offset: string): string {
  const sign = offset.startsWith('-') ? -1 : 1
  const [hh, mm] = offset === 'Z' ? [0, 0] : offset.slice(1).split(':').map(Number)
  const shift = sign * ((hh ?? 0) * 60 + (mm ?? 0)) * 60_000
  return `${new Date(instant + shift).toISOString().slice(0, 19)}${offset}`
}

function hop(from: Point, to: Point, transit: boolean): { minutes: number; legs: LegResponse[] } {
  const meters = haversine(from, to) * DETOUR
  // The mock knows no streets: a slight bow, so that a hop back does not lie on the way there.
  const geometry = Array.from({ length: 17 }, (_, i) => {
    const along = i / 16
    const aside = 0.12 * Math.sin(along * Math.PI)
    const [dLat, dLon] = [to.lat - from.lat, to.lon - from.lon]
    return [from.lat + dLat * along + dLon * aside * 0.6, from.lon + dLon * along - dLat * aside]
  })
  const ride = transit && meters >= MIN_RIDE_METERS
  const minutes = ride
    ? RIDE_WAIT_MINUTES + meters / RIDE_METERS_PER_MINUTE
    : meters / WALK_METERS_PER_MINUTE
  const leg: LegResponse = {
    source_id: 'a',
    target_id: 'b',
    transit_mode: ride ? 'TRAM' : 'WALK',
    vehicle_mode: ride ? 'TRAM' : null,
    is_transit: ride,
    is_fallback: false,
    route_name: ride ? '4' : null,
    route_long_name: null,
    route_color: null,
    headsign: null,
    agency_name: null,
    from_name: null,
    to_name: null,
    from_stop_code: null,
    to_stop_code: null,
    itinerary_transfers: null,
    travel_time_minutes: minutes,
    distance_meters: meters,
    geometry,
  }
  return { minutes, legs: [leg] }
}

/** How each alternative picks its next stop; the first is the one the design calls "most sights". */
const STRATEGIES: ((poi: Poi, travel: number, interested: boolean) => number)[] = [
  (poi, travel, interested) =>
    (interested ? 3 : 1) / (travel + (poi.visit_duration?.avg_m ?? 45) / 3),
  (_poi, travel) => 1 / (travel + 1),
  (poi, travel, interested) =>
    (poi.categories.some((c) => c === 'park_garden' || c === 'nature') ? 6 : interested ? 2 : 1) /
    (travel + 1),
]

function pseudo(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280
  return x - Math.floor(x)
}

function walkThrough(
  request: ItineraryRequest,
  pois: Poi[],
  strategy: number,
): SolutionResponse | null {
  const start = request.start
  const startTime = request.start_time
  const endTime = request.end_time
  if (!start || !startTime || !endTime) return null
  const origin: Point = { lat: start.latitude, lon: start.longitude }
  const finishAt: Point = request.end
    ? { lat: request.end.latitude, lon: request.end.longitude }
    : origin
  const offset = offsetOf(startTime)
  const begin = Date.parse(startTime)
  const finish = Date.parse(endTime)
  const transit = request.transit ?? true
  const score = STRATEGIES[strategy % STRATEGIES.length] as (typeof STRATEGIES)[number]
  const { categories = {}, must_visit: must = [], forbidden = [] } = request.preferences ?? {}
  const wanted = new Set<string>([...(request.interests ?? []), ...Object.keys(categories)])

  let at = begin
  let here = origin
  const left = pois.filter((p) => !forbidden.includes(p.id))
  const stops: { poi: Poi; arrival: number; departure: number; hop: ReturnType<typeof hop> }[] = []
  for (;;) {
    let best: { poi: Poi; rank: number; hop: ReturnType<typeof hop> } | null = null
    for (const poi of left) {
      const there = { lat: poi.location.lat, lon: poi.location.lon }
      const toThere = hop(here, there, transit)
      const visit = poi.visit_duration?.avg_m ?? 45
      const back = hop(there, finishAt, transit).minutes
      if (at + (toThere.minutes + visit + back) * 60_000 > finish) continue
      // Past the first three, strategies are shaken up, so more alternatives differ.
      const jitter =
        strategy >= 3 ? 0.5 + pseudo(strategy * 31 + stops.length * 7 + left.indexOf(poi)) : 1
      const rank =
        score(
          poi,
          toThere.minutes,
          poi.categories.some((c) => wanted.has(c)),
        ) *
        jitter *
        (must.includes(poi.id) ? 1000 : 1)
      if (!best || rank > best.rank) best = { poi, rank, hop: toThere }
    }
    if (!best) break
    const arrival = at + best.hop.minutes * 60_000
    const departure = arrival + (best.poi.visit_duration?.avg_m ?? 45) * 60_000
    stops.push({ poi: best.poi, arrival, departure, hop: best.hop })
    left.splice(left.indexOf(best.poi), 1)
    at = departure
    here = { lat: best.poi.location.lat, lon: best.poi.location.lon }
  }
  if (stops.length === 0) return null

  const home = hop(here, finishAt, transit)
  const homeAt = at + home.minutes * 60_000
  const schedule = [
    {
      node_id: 'start',
      name: 'Start',
      arrival_time: isoAt(begin, offset),
      departure_time: isoAt(begin, offset),
      visit_duration_minutes: 0,
      wait_minutes: 0,
      lat: origin.lat,
      lon: origin.lon,
    },
    ...stops.map((s) => ({
      node_id: s.poi.id,
      name: s.poi.name_en ?? s.poi.id,
      arrival_time: isoAt(s.arrival, offset),
      departure_time: isoAt(s.departure, offset),
      visit_duration_minutes: (s.departure - s.arrival) / 60_000,
      wait_minutes: 0,
      lat: s.poi.location.lat,
      lon: s.poi.location.lon,
    })),
    {
      node_id: request.end ? 'end' : 'start',
      name: request.end ? 'End' : 'Start',
      arrival_time: isoAt(homeAt, offset),
      departure_time: isoAt(homeAt, offset),
      visit_duration_minutes: 0,
      wait_minutes: 0,
      lat: finishAt.lat,
      lon: finishAt.lon,
    },
  ]
  const hops = [...stops.map((s) => s.hop), home]
  const sum = (pick: (h: ReturnType<typeof hop>) => number) => hops.reduce((t, h) => t + pick(h), 0)
  const walking = hops.reduce(
    (t, h) =>
      t + h.legs.filter((l) => !l.is_transit).reduce((m, l) => m + l.travel_time_minutes, 0),
    0,
  )
  return {
    route: schedule.map((s) => s.node_id),
    schedule,
    legs: hops.map((h) => h.legs),
    solved: true,
    solver_name: 'mock',
    optimality_gap: null,
    metadata: {},
    timetable_notice: null,
    total_utility: stops.length,
    total_travel_time_minutes: sum((h) => h.minutes),
    total_visit_time_minutes: stops.reduce((t, s) => t + (s.departure - s.arrival) / 60_000, 0),
    total_walking_time_minutes: walking,
    total_wait_time_minutes: 0,
    total_transfers: 0,
  }
}

/** Up to `count` different alternatives, the one with most places first. */
export function solve(request: ItineraryRequest, pois: Poi[]): SolutionResponse[] {
  const seen = new Set<string>()
  const alternatives: SolutionResponse[] = []
  for (let strategy = 0; strategy < (request.count ?? 3) * 3; strategy++) {
    const solution = walkThrough(request, pois, strategy)
    const key = solution?.route.join()
    if (!solution || !key || seen.has(key)) continue
    seen.add(key)
    alternatives.push(solution)
    if (alternatives.length === (request.count ?? 3)) break
  }
  return alternatives.sort((a, b) => b.total_utility - a.total_utility)
}
