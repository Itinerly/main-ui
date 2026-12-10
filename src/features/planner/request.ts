import type { Area, ItineraryRequest } from '@/api'
import { zonedIso } from '@/shared/lib/time'
import type { PlanSearch } from './search'

/** The URL's plan settings, as the backend wants them. Times are local to the area. */
export function toRequest(search: PlanSearch, area: Area): ItineraryRequest {
  const tz = area.timezone
  return {
    area: area.slug,
    start: { latitude: search.lat, longitude: search.lon },
    start_time: zonedIso(search.date, search.from, tz),
    end_time: zonedIso(search.date, search.to, tz),
    preferences: {
      // Loved kinds count for more, avoided ones for less; neither is a filter.
      categories: { ...search.interests },
      prefer_free_entry: false,
      prefer_variety: false,
      require_wheelchair: false,
    },
    transit: search.transit,
    count: search.count,
    method: search.method,
    max_pois: search.maxPois,
    travel_time_limit: search.travelLimitMinutes ?? null,
    min_rating: 0,
    engine: 'otp',
  }
}
