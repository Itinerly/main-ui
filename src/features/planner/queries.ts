import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { ApiError, type ItineraryRequest, solveItinerary } from '@/api'
import { type Route, toRoutes } from '@/features/itinerary'
import { lighterRequest } from './request'
import type { Submitted } from './store'

/** The solve under way. */
export interface Attempt {
  /** Asked with fewer places, after the full request ran out of time. */
  lighter: boolean
}

/**
 * The routes the backend plans for a request. The same request never solves twice, and a failed
 * one is not retried by itself: solving is slow, and the traveller decides. The exception is a
 * request that ran out of time, which is asked once more with less to work out.
 */
export function usePlan(submitted: Submitted | null) {
  const [attempt, setAttempt] = useState<Attempt | null>(null)

  const solve = async (request: ItineraryRequest, lighter: boolean, signal: AbortSignal) => {
    setAttempt({ lighter })
    return toRoutes(await solveItinerary(request, signal))
  }

  const plan = useQuery({
    // Whether places were asked for is not in the request, but a plan made with fewer places will not
    // do once they are.
    queryKey: ['plan', submitted?.request, (submitted?.must.length ?? 0) > 0],
    enabled: submitted !== null,
    queryFn: async ({ signal }): Promise<Route[]> => {
      const { request, must } = submitted as Submitted
      try {
        return await solve(request, false, signal)
      } catch (error) {
        const timedOut = error instanceof ApiError && error.isTimeout
        const lighter = timedOut && !signal.aborted ? lighterRequest(request, must.length) : null
        if (!lighter) throw error
        return solve(lighter, true, signal)
      }
    },
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 30 * 60_000,
    retry: false,
  })
  return { plan, attempt }
}
