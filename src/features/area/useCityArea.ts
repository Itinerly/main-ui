import { useQuery } from '@tanstack/react-query'
import { type CityAreaInfo, getCityArea } from '@/api'
import type { City } from '@/features/city'

/**
 * Where a trip in the city may start and end. Undefined while loading or if it cannot be had: the
 * app then lets any point through, and the backend, which holds the same rule, decides.
 */
export function useCityArea(city: City): CityAreaInfo | undefined {
  return useQuery({
    queryKey: ['area', city.slug],
    queryFn: ({ signal }) => getCityArea(city.slug, signal),
    staleTime: Number.POSITIVE_INFINITY,
  }).data
}
