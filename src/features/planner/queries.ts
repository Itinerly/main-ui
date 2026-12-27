import { useQuery } from '@tanstack/react-query'
import { ApiError, type ItineraryRequest, solveItinerary } from '@/api'
import { type Route, toRoutes } from '@/features/itinerary'
import { lighterRequest } from './request'
import type { Submitted } from './store'

/**
 * The routes the backend plans for a request. The same request never solves twice, and a failed
 * one is not retried by itself: solving is slow, and the traveller decides. The exception is a
 * request that ran out of time, which is asked once more with less to work out.
 */
export function usePlan(submitted: Submitted | null) {
  const solve = async (request: ItineraryRequest, signal: AbortSignal) =>
    toRoutes(await solveItinerary(request, signal))

  return useQuery({
    queryKey: ['plan', submitted?.request],
    enabled: submitted !== null,
    queryFn: async ({ signal }): Promise<Route[]> => {
      const { request, must } = submitted as Submitted
      try {
        return await solve(request, signal)
      } catch (error) {
        const timedOut = error instanceof ApiError && error.isTimeout
        const lighter = timedOut && !signal.aborted ? lighterRequest(request, must.length) : null
        if (!lighter) throw error
        return solve(lighter, signal)
      }
    },
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 30 * 60_000,
    retry: false,
  })
}
