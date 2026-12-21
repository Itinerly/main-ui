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

/** The last clock time the day can run to: hours past the start, never into the next day. */
export function endTime(draft: Draft): string {
  return addMinutesToClock(draft.startTime, draft.hours * 60)
}

/** The longest day that still ends on the same date. */
export function maxHours(startTime: string): number {
  const [hh = 0, mm = 0] = startTime.split(':').map(Number)
  return Math.max(1, Math.floor((24 * 60 - 1 - (hh * 60 + mm)) / 60))
}

/** The draft as the solver wants it, or null while the draft has no start point. */
export function toRequest(draft: Draft, city: City, now = new Date()): ItineraryRequest | null {
  const start = draft.startPoint
  if (!start) return null
  const date = tripDate(draft, city, now)
  return {
    city: city.slug,
    start: { latitude: start.lat, longitude: start.lon },
    start_time: zonedIso(date, draft.startTime, city.timezone),
    end_time: zonedIso(date, endTime(draft), city.timezone),
    interests: categoriesOf(draft.interests),
    transit: draft.travel === 'transit',
    count: draft.must.length + draft.avoid.length > 0 ? COUNT_WHEN_FILTERING : ROUTE_COUNT,
    // The rest of the contract's fields, at the backend's own defaults: its types call them
    // required, as they are always present in what it describes.
    engine: 'otp',
    method: 'heuristic',
    max_pois: 25,
    min_rating: 0,
    multi_day: false,
    parallel: true,
  }
}
