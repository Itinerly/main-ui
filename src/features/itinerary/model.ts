/**
 * The app's own shape for a solved plan, and the one place that converts the API's shape
 * into it. If the backend's response changes, this is usually the only file to touch.
 *
 * What it reshapes:
 * - legs come apart from the stops; here they are hops, with a time also where none was found;
 * - coordinates arrive as [lat, lon]; here they are GeoJSON [lon, lat];
 * - a one-day answer becomes `days: [day]`, so multi-day needs no new screens.
 */
import type {
  DaySolutionResponse,
  ItineraryResponse,
  LegResponse,
  MultiDayItineraryResponse,
  MultiDaySolutionResponse,
  SearchOutcome,
  SolutionResponse,
  TimetableNotice,
} from '@/api'
import type { LngLat } from '@/features/map'
import { lineColor } from '@/shared/lib/colors'
import { counted, formatDistance, formatMinutes, humanize } from '@/shared/lib/format'

export interface Plan {
  /** Best first, by the score of the whole trip, as the backend answers. */
  alternatives: Alternative[]
  /** What each of the traveller's own searches found. Empty without any. */
  searches: SearchOutcome[]
}

export interface Alternative {
  /** The backend's: the same places in the same order keep it when the plan is solved again. */
  id: string
  /** 1 for the best. Also picks the route's colour and its letter. */
  number: number
  score: number
  days: Day[]
  totals: Totals
  /** The must-visit places, by id, that did not fit on any of the days. */
  skipped: string[]
}

interface Totals {
  places: number
  visitMinutes: number
  travelMinutes: number
  walkingMinutes: number
  waitMinutes: number
}

export interface Day {
  stops: Stop[]
  /** `hops[i]` goes from `stops[i]` to `stops[i + 1]`. */
  hops: Hop[]
  notice: TimetableNotice | null
  score: number
  totals: Totals
}

export interface Stop {
  id: string
  name: string
  kind: 'start' | 'place' | 'end'
  /** 1-based number among the day's places; null for start and end. */
  number: number | null
  position: LngLat | null
  arrival: string
  departure: string
  visitMinutes: number
  waitMinutes: number
}

export interface Hop {
  /** False when the backend found no route for this hop: no legs, and `minutes` is the schedule's. */
  routed: boolean
  legs: Leg[]
  minutes: number
  meters: number
}

export interface Leg {
  mode: 'walk' | 'ride'
  /** "Tram", "Bus"…; null for walking. */
  vehicle: string | null
  minutes: number
  meters: number
  path: LngLat[]
  /** The backend's fallback guess rather than a routed path. */
  estimated: boolean
  line: Line | null
}

interface Line {
  name: string
  color: string | null
  headsign: string | null
  fromStop: string | null
  toStop: string | null
}

type RawTotals = Pick<
  SolutionResponse | DaySolutionResponse | MultiDaySolutionResponse,
  | 'total_utility'
  | 'total_visit_time_minutes'
  | 'total_travel_time_minutes'
  | 'total_walking_time_minutes'
  | 'total_wait_time_minutes'
>

type DayLike = Pick<SolutionResponse | DaySolutionResponse, 'schedule' | 'legs' | 'hop_routing'> &
  RawTotals & {
    timetable_notice?: TimetableNotice | null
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
  return VEHICLES[mode] ?? humanize(mode)
}

function minutesBetween(fromIso: string, toIso: string): number {
  return Math.max(0, (Date.parse(toIso) - Date.parse(fromIso)) / 60_000)
}

/**
 * The backend's `[lat, lon]` points as GeoJSON `[lon, lat]`. They arrive typed as plain
 * `number[]`, so a point that is not exactly two finite numbers is dropped, not drawn.
 */
export function toPath(geometry: number[][] | null | undefined): LngLat[] {
  const path: LngLat[] = []
  for (const point of geometry ?? []) {
    const [lat, lon] = point
    if (point.length === 2 && isFiniteNumber(lat) && isFiniteNumber(lon)) path.push([lon, lat])
  }
  return path
}

function isFiniteNumber(value: number | undefined): value is number {
  return Number.isFinite(value)
}

function toLeg(raw: LegResponse): Leg {
  const ride = raw.is_transit
  return {
    mode: ride ? 'ride' : 'walk',
    vehicle: ride ? vehicleLabel(raw.vehicle_mode ?? raw.transit_mode) : null,
    minutes: raw.travel_time_minutes,
    meters: raw.distance_meters,
    path: toPath(raw.geometry),
    estimated: raw.is_fallback,
    line: ride
      ? {
          name: raw.route_name ?? raw.route_long_name ?? vehicleLabel(raw.transit_mode),
          color: lineColor(raw.route_color),
          headsign: raw.headsign ?? null,
          fromStop: raw.from_name ?? null,
          toStop: raw.to_name ?? null,
        }
      : null,
  }
}

function toDay(raw: DayLike): Day {
  const last = raw.schedule.length - 1
  let placeNumber = 0
  const stops: Stop[] = raw.schedule.map((s, i) => {
    const kind = i === 0 ? 'start' : i === last ? 'end' : 'place'
    return {
      id: s.node_id,
      name: kind === 'start' ? 'Your start' : kind === 'end' ? 'Your end' : s.name,
      kind,
      number: kind === 'place' ? ++placeNumber : null,
      position: s.lat != null && s.lon != null ? [s.lon, s.lat] : null,
      arrival: s.arrival_time,
      departure: s.departure_time,
      visitMinutes: s.visit_duration_minutes,
      waitMinutes: s.wait_minutes,
    }
  })

  const hops: Hop[] = stops.slice(0, -1).map((from, i) => {
    const to = stops[i + 1] as Stop
    const legs = (raw.legs[i] ?? []).map(toLeg)
    const routed = raw.hop_routing[i] === 'routed'
    return {
      routed,
      legs,
      minutes: routed
        ? legs.reduce((sum, leg) => sum + leg.minutes, 0)
        : minutesBetween(from.departure, to.arrival),
      meters: legs.reduce((sum, leg) => sum + leg.meters, 0),
    }
  })

  return {
    stops,
    hops,
    notice: raw.timetable_notice ?? null,
    score: raw.total_utility,
    totals: toTotals(raw, placeNumber),
  }
}

function toTotals(raw: RawTotals, places: number): Totals {
  return {
    places,
    visitMinutes: raw.total_visit_time_minutes,
    travelMinutes: raw.total_travel_time_minutes,
    walkingMinutes: raw.total_walking_time_minutes,
    waitMinutes: raw.total_wait_time_minutes,
  }
}

/** Convert a one-day answer (`POST /solver/itinerary`) into a Plan. */
export function toPlan(response: ItineraryResponse): Plan {
  return {
    alternatives: toAlternatives(response.alternatives.map((r) => ({ days: [r], totals: r }))),
    searches: response.personalization.searches,
  }
}

/** Convert a multi-day answer (`POST /solver/itinerary/multi-day`) into a Plan. */
export function toMultiDayPlan(response: MultiDayItineraryResponse): Plan {
  return {
    alternatives: toAlternatives(response.alternatives.map((r) => ({ days: r.days, totals: r }))),
    searches: response.personalization.searches,
  }
}

function toAlternatives(
  items: { days: DayLike[]; totals: RawTotals & { id: string; skipped_must_visit: string[] } }[],
): Alternative[] {
  return items.map(({ days: rawDays, totals }, index): Alternative => {
    const days = rawDays.map(toDay)
    return {
      id: totals.id,
      number: index + 1,
      score: totals.total_utility,
      days,
      totals: toTotals(
        totals,
        days.reduce((sum, d) => sum + d.totals.places, 0),
      ),
      skipped: totals.skipped_must_visit,
    }
  })
}

/** An alternative's part on one day, or all of it (null). */
export function onDay(
  alternative: Alternative,
  day: number | null,
): Pick<Alternative, 'days' | 'score' | 'totals'> {
  const only = day === null ? undefined : alternative.days[day]
  return only ? { days: [only], score: only.score, totals: only.totals } : alternative
}

/** The places visited on these days, in order, without the starts and ends. */
export function placesOf(days: Day[]): Stop[] {
  return days.flatMap((day) => day.stops).filter((stop) => stop.kind === 'place')
}

/** Every point a route passes through, or all of them (null), on one day or on every day (null). */
export function planCoordinates(plan: Plan, routeId: string | null, day: number | null): LngLat[] {
  const route = plan.alternatives.find((a) => a.id === routeId)
  return (route ? [route] : plan.alternatives)
    .flatMap((a) => onDay(a, day).days)
    .flatMap((d) => d.hops)
    .flatMap((hop) => hop.legs)
    .flatMap((leg) => leg.path)
}

/** `'A'` for the first route in the list, `'B'` for the next: what a route is called in short. */
export function routeLetter({ number }: Pick<Alternative, 'number'>): string {
  return String.fromCharCode(64 + number)
}

/** How long a route takes, from leaving its start to reaching its end. */
export function wholeMinutes({ visitMinutes, travelMinutes, waitMinutes }: Totals): number {
  return visitMinutes + travelMinutes + waitMinutes
}

/** `'7h 50m · 7 places · 12.3 km'`: how much there is to one day, or to all of them, in one line. */
export function daysSummary({ days, totals }: Pick<Alternative, 'days' | 'totals'>): string {
  const meters = days.reduce((sum, d) => d.hops.reduce((s, hop) => s + hop.meters, sum), 0)
  return [
    formatMinutes(wholeMinutes(totals)),
    counted(totals.places, 'place'),
    meters > 0 && formatDistance(meters),
  ]
    .filter(Boolean)
    .join(' · ')
}

/** The timetable notices of one day, or of every day (null). The same for all alternatives. */
export function planNotices(plan: Plan, day: number | null): TimetableNotice[] {
  const [first] = plan.alternatives
  return first ? onDay(first, day).days.flatMap((d) => d.notice ?? []) : []
}
