/**
 * The app's own shape for a solved plan, and the one place that converts the API's shape
 * into it. If the backend's response changes, this is usually the only file to touch.
 *
 * What it reshapes:
 * - legs are matched to stops by list position; here each hop names its own ends;
 * - coordinates arrive as [lat, lon]; here they are GeoJSON [lon, lat];
 * - a one-day answer becomes `days: [day]`, so multi-day needs no new screens.
 */
import type {
  DaySolutionResponse,
  ItineraryResponse,
  LegResponse,
  MultiDayItineraryResponse,
  MultiDaySolutionResponse,
  SolutionResponse,
  StopReason,
  TimetableNotice,
} from '@/api'
import type { LngLat } from '@/features/map'
import { lineColor } from '@/shared/lib/colors'
import { humanize } from '@/shared/lib/format'

export interface Plan {
  alternatives: Alternative[]
}

export interface Alternative {
  /** `number` as a string, for URLs. The backend gives alternatives no id of their own. */
  id: string
  /** 1-based, in the order the solver returned them. Also picks the route colour. */
  number: number
  score: number
  days: Day[]
  totals: Totals
}

export interface Totals {
  places: number
  visitMinutes: number
  travelMinutes: number
  walkingMinutes: number
  waitMinutes: number
  transfers: number
}

export interface Day {
  stops: Stop[]
  /** `hops[i]` goes from `stops[i]` to `stops[i + 1]`. */
  hops: Hop[]
  notice: TimetableNotice | null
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
  /** Why the place fits the traveller's preferences, strongest first. Empty for start and end. */
  reasons: StopReason[]
}

export interface Hop {
  fromId: string
  toId: string
  /** Empty when the backend found no route for this hop. */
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

export interface Line {
  name: string
  color: string | null
  headsign: string | null
  fromStop: string | null
  toStop: string | null
}

type DayLike = Pick<SolutionResponse | DaySolutionResponse, 'route' | 'schedule' | 'legs'> & {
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
      reasons: s.reasons,
    }
  })

  const hops: Hop[] = stops.slice(0, -1).map((from, i) => {
    const to = stops[i + 1] as Stop
    const legs = (raw.legs[i] ?? []).map(toLeg)
    return {
      fromId: from.id,
      toId: to.id,
      legs,
      minutes:
        legs.length > 0
          ? legs.reduce((sum, leg) => sum + leg.minutes, 0)
          : minutesBetween(from.departure, to.arrival),
      meters: legs.reduce((sum, leg) => sum + leg.meters, 0),
    }
  })

  return { stops, hops, notice: raw.timetable_notice ?? null }
}

type RawTotals = Pick<
  SolutionResponse | MultiDaySolutionResponse,
  | 'total_utility'
  | 'total_visit_time_minutes'
  | 'total_travel_time_minutes'
  | 'total_walking_time_minutes'
  | 'total_wait_time_minutes'
  | 'total_transfers'
>

/** Convert a one-day answer (`POST /solver/itinerary`) into a Plan. */
export function toPlan(response: ItineraryResponse): Plan {
  return toAlternatives(response.alternatives.map((r) => ({ days: [r], totals: r })))
}

/** Convert a multi-day answer (`POST /solver/itinerary/multi-day`) into a Plan. */
export function toMultiDayPlan(response: MultiDayItineraryResponse): Plan {
  return toAlternatives(response.alternatives.map((r) => ({ days: r.days, totals: r })))
}

function toAlternatives(items: { days: DayLike[]; totals: RawTotals }[]): Plan {
  const alternatives = items.map(({ days: rawDays, totals }, index): Alternative => {
    const days = rawDays.map(toDay)
    return {
      id: String(index + 1),
      number: index + 1,
      score: totals.total_utility,
      days,
      totals: {
        places: days.reduce((sum, d) => sum + d.stops.filter((s) => s.kind === 'place').length, 0),
        visitMinutes: totals.total_visit_time_minutes,
        travelMinutes: totals.total_travel_time_minutes,
        walkingMinutes: totals.total_walking_time_minutes,
        waitMinutes: totals.total_wait_time_minutes,
        transfers: totals.total_transfers,
      },
    }
  })
  return { alternatives }
}

export type SortKey = 'score' | 'travel' | 'walking'

export function sortAlternatives(alternatives: Alternative[], key: SortKey): Alternative[] {
  const by: Record<SortKey, (a: Alternative, b: Alternative) => number> = {
    score: (a, b) => b.score - a.score,
    travel: (a, b) => a.totals.travelMinutes - b.totals.travelMinutes,
    walking: (a, b) => a.totals.walkingMinutes - b.totals.walkingMinutes,
  }
  return [...alternatives].sort(by[key])
}

/** The first timetable notice of any day, if the plan has one. Same for all alternatives. */
export function planNotice(plan: Plan): TimetableNotice | null {
  return plan.alternatives[0]?.days.find((d) => d.notice)?.notice ?? null
}
