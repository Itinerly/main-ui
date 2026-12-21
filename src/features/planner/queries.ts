import { useQuery } from '@tanstack/react-query'
import { solveItinerary } from '@/api'
import { type Route, toRoutes } from '@/features/itinerary'
import type { Submitted } from './store'

/**
 * The routes the backend plans for a request. The same request never solves twice, and a failed
 * one is not retried by itself: solving is slow, and the traveller decides.
 */
export function usePlan(submitted: Submitted | null) {
  return useQuery({
    queryKey: ['plan', submitted?.request],
    enabled: submitted !== null,
    queryFn: async ({ signal }): Promise<Route[]> =>
      toRoutes(await solveItinerary((submitted as Submitted).request, signal)),
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 30 * 60_000,
    retry: false,
  })
}
