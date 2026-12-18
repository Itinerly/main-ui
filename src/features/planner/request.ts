import type {
  Area,
  CategoryRatings,
  ItineraryRequest,
  MultiDayItineraryRequest,
  PoiCategory,
  Preferences,
} from '@/api'
import { weekdayOf, zonedIso } from '@/shared/lib/time'
import { tripDates } from './days'
import { placesPicked } from './places'
import type { DaySettings, PlanSearch } from './search'

function toPreferences(search: PlanSearch): Preferences {
  const categories: CategoryRatings = {}
  const excluded: PoiCategory[] = []
  for (const [category, level] of Object.entries(search.interests)) {
    // Loved kinds count for more, avoided ones for less. Only `never` is a filter.
    if (level === 'never') excluded.push(category as PoiCategory)
    else if (level) categories[category as PoiCategory] = level
  }
  return {
    categories,
    excluded_categories: excluded,
    must_visit: placesPicked(search.places, 'must'),
    forbidden: placesPicked(search.places, 'never'),
    searches: search.searches,
    prefer_free_entry: search.preferFree,
    prefer_variety: search.preferVariety,
    require_wheelchair: search.wheelchair,
  }
}

/**
 * How many places the solver considers. The must-visit ones are always among them, and the backend
 * refuses a request with more of them than this.
 */
function placesToConsider({ maxPois, places }: PlanSearch): number {
  return Math.max(maxPois, placesPicked(places, 'must').length)
}

/** What both kinds of request share: everything that is the same for the whole trip. */
function tripSettings(search: PlanSearch, area: Area) {
  return {
    area: area.slug,
    preferences: toPreferences(search),
    transit: search.transit,
    count: search.count,
    method: search.method,
    max_pois: placesToConsider(search),
    min_rating: 0,
    engine: 'otp',
  } as const
}

/**
 * Whether the plan goes to the multi-day endpoint. The one-day endpoint always ends the day where
 * it starts, so a single day that ends elsewhere is sent as a trip of one day.
 */
export function isTripRequest({ days }: Pick<PlanSearch, 'days'>): boolean {
  return days.length > 1 || days[0]?.end !== undefined
}

/** A one-day plan's settings, as the backend wants them. Times are local to the area. */
export function toRequest(search: PlanSearch, area: Area): ItineraryRequest {
  const day = search.days[0] as DaySettings
  return {
    ...tripSettings(search, area),
    start: { latitude: day.lat, longitude: day.lon },
    start_time: zonedIso(search.date, day.from, area.timezone),
    end_time: zonedIso(search.date, day.to, area.timezone),
    travel_time_limit: day.travelLimitMinutes ?? null,
  }
}

/** A trip's settings, day by day, as the backend wants them. */
export function toMultiDayRequest(search: PlanSearch, area: Area): MultiDayItineraryRequest {
  const dates = tripDates(search)
  return {
    ...tripSettings(search, area),
    // Each day's own limit is below. The trip's would fill in for the days without one.
    travel_time_limit: null,
    days: search.days.map((day, i) => {
      const date = dates[i] as string
      return {
        day_of_week: weekdayOf(date),
        start_latitude: day.lat,
        start_longitude: day.lon,
        // Null ends the day where it starts.
        end_latitude: day.end?.lat ?? null,
        end_longitude: day.end?.lon ?? null,
        start_time: zonedIso(date, day.from, area.timezone),
        end_time: zonedIso(date, day.to, area.timezone),
        travel_time_limit: day.travelLimitMinutes ?? null,
        // Required by the contract, but the solver only goes by the trip's.
        max_pois: placesToConsider(search),
      }
    }),
  }
}
