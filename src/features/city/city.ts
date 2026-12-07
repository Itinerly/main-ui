import { queryOptions, useSuspenseQuery } from '@tanstack/react-query'
import { ApiError, type City, getCities } from '@/api'

/**
 * The city the app plans in, from `GET /cities`. The backend serves one city today, so the
 * first one is used; a city picker goes here once it serves more.
 */
export const cityQuery = queryOptions({
  queryKey: ['city'],
  queryFn: async (): Promise<City> => {
    const [city] = await getCities()
    if (!city) {
      throw new ApiError({
        status: 503,
        title: 'No city is ready yet',
        detail: 'The server has no city prepared for planning.',
      })
    }
    return city
  },
  staleTime: Number.POSITIVE_INFINITY,
})

/** The current city. The root route loads it before anything renders, so it never waits. */
export function useCity(): City {
  return useSuspenseQuery(cityQuery).data
}

/** Metres from the city's centre to its farthest corner: a circle that covers the whole city. */
export function cityRadiusMeters(city: City): number {
  const { center, bounds } = city
  const corners = [
    [bounds.min_lon, bounds.min_lat],
    [bounds.max_lon, bounds.min_lat],
    [bounds.min_lon, bounds.max_lat],
    [bounds.max_lon, bounds.max_lat],
  ] as const
  return Math.max(...corners.map(([lon, lat]) => metersBetween(center.lon, center.lat, lon, lat)))
}

function metersBetween(lon1: number, lat1: number, lon2: number, lat2: number): number {
  const rad = Math.PI / 180
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2
  return 2 * 6_371_000 * Math.asin(Math.sqrt(a))
}
