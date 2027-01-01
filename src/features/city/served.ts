import { queryOptions } from '@tanstack/react-query'
import { type CityInfo, getCities } from '@/api'
import type { City } from './cities'

export const citiesQuery = queryOptions({
  queryKey: ['cities'],
  queryFn: ({ signal }) => getCities(signal),
  staleTime: 60 * 60_000,
})

/**
 * The cities as the backend serves them: it says which can be planned in and how many places each
 * has. The app's own list stands in until it has answered, or when it cannot.
 */
export function served(cities: City[], backend: CityInfo[] | undefined) {
  const counts = new Map(backend?.map((city) => [city.slug, city.place_count]))
  return cities.map((city) => ({
    ...city,
    available: backend ? counts.has(city.slug) : city.available,
    placeCount: counts.get(city.slug),
  }))
}
