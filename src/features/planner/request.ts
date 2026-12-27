import type { ItineraryRequest } from '@/api'
import type { City } from '@/features/city'
import { addMinutesToClock } from '@/shared/lib/format'
import { addDays, todayIn, zonedIso } from '@/shared/lib/time'
import { categoriesOf } from './interests'
import type { Draft } from './store'

/** How many routes the design shows. */
export const ROUTE_COUNT = 3
/** More are asked for when places must or must not be in them: the app picks from these. */
const COUNT_WHEN_FILTERING = 10

/** The date the trip is on, in the city. */
export function tripDate(draft: Draft, city: City, now = new Date()): string {
  const today = todayIn(city.timezone, now)
  if (draft.day === 'today') return today
  if (draft.day === 'tomorrow') return addDays(today, 1)
  return draft.date || today
}

/** The shortest day the form allows. */
export const MIN_DAY_MINUTES = 60
/** The last clock time a day can end at: never into the next date. */
export const LATEST_END = '23:59'

export const clockMinutes = (clock: string): number => {
  const [hh = 0, mm = 0] = clock.split(':').map(Number)
  return hh * 60 + mm
}

/** The earliest end for a start: `MIN_DAY_MINUTES` later. */
export const earliestEnd = (startTime: string): string =>
  addMinutesToClock(startTime, MIN_DAY_MINUTES)

/** Whether a day starting at `startTime` can still be given a valid end. */
export const canEndAfter = (startTime: string): boolean =>
  clockMinutes(startTime) + MIN_DAY_MINUTES <= clockMinutes(LATEST_END)

/** An end time held between the earliest the start allows and the end of the date. */
export function clampEnd(startTime: string, end: string): string {
  const earliest = earliestEnd(startTime)
  return clockMinutes(end) < clockMinutes(earliest) ? earliest : end
}

/** Places the solver weighs; the time a solve takes grows with their square. */
const MAX_POIS = 25
const LIGHTER_MAX_POIS = 12

/**
 * The same day with fewer places to weigh, for when the solver ran out of time: about a quarter of
 * the travel times to look up. Null when it could lose places the app itself has to find in the
 * routes, as the traveller would then be told they do not fit.
 */
export function lighterRequest(request: ItineraryRequest, must: number): ItineraryRequest | null {
  if (must > 0 || request.max_pois <= LIGHTER_MAX_POIS) return null
  return { ...request, max_pois: LIGHTER_MAX_POIS }
}

/** The draft as the solver wants it, or null while the draft has no start point. */
export function toRequest(draft: Draft, city: City, now = new Date()): ItineraryRequest | null {
  const start = draft.startPoint
  if (!start) return null
  const date = tripDate(draft, city, now)
  return {
    city: city.slug,
    start: { latitude: start.lat, longitude: start.lon },
    // Left out, the day is a round trip.
    ...(draft.endPoint && { end: { latitude: draft.endPoint.lat, longitude: draft.endPoint.lon } }),
    start_time: zonedIso(date, draft.startTime, city.timezone),
    end_time: zonedIso(date, clampEnd(draft.startTime, draft.endTime), city.timezone),
    interests: categoriesOf(draft.interests),
    transit: draft.travel === 'transit',
    count: draft.must.length + draft.avoid.length > 0 ? COUNT_WHEN_FILTERING : ROUTE_COUNT,
    // The rest of the contract's fields, at the backend's own defaults: its types call them
    // required, as they are always present in what it describes.
    engine: 'otp',
    method: 'heuristic',
    max_pois: MAX_POIS,
    min_rating: 0,
    multi_day: false,
    parallel: true,
  }
}
