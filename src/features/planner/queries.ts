import { useQuery } from '@tanstack/react-query'
import { solveItinerary } from '@/api'
import { useCity } from '@/features/city'
import { toPlan } from '@/features/itinerary'
import { toRequest } from './request'
import type { PlanSearch } from './search'

/**
 * The solved plan for these settings. The settings are the cache key, so going back,
 * refreshing a page or opening Explore never runs the solver twice for the same plan.
 */
export function usePlanQuery(search: PlanSearch | null) {
  const city = useCity()
  return useQuery({
    queryKey: ['plan', city.slug, search],
    queryFn: async ({ signal }) => {
      if (!search) throw new Error('usePlanQuery ran without settings')
      return toPlan(await solveItinerary(toRequest(search, city), signal))
    },
    enabled: search !== null,
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 30 * 60_000,
    retry: false,
  })
}
