import type { City, ItineraryRequest } from '@/api'
import { zonedIso } from '@/shared/lib/time'
import type { PlanSearch } from './search'

/** The URL's plan settings, as the backend wants them. Times are local to the city. */
export function toRequest(search: PlanSearch, city: City): ItineraryRequest {
  const tz = city.timezone
  return {
    city: city.slug,
    multi_day: false,
    start: { latitude: search.lat, longitude: search.lon },
    start_time: zonedIso(search.date, search.from, tz),
    end_time: zonedIso(search.date, search.to, tz),
    interests: search.interests,
    transit: search.transit,
    count: search.count,
    method: search.method,
    max_pois: search.maxPois,
    travel_time_limit: search.travelLimitMinutes ?? null,
    min_rating: 0,
    engine: 'otp',
  }
}
