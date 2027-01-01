import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ApiError, type ItineraryRequest, solveItinerary } from '@/api'
import { type Route, toRoutes } from '@/features/itinerary'
import { planId, useBuilt } from './built'
import { lighterRequest } from './request'
import { timesKey, useSolveTimes } from './solveTimes'
import { type Submitted, type Travel, usePlanner } from './store'

/** The solve under way. */
export interface Attempt {
  startedAt: number
  city: string
  travel: Travel
  /** Asked with fewer places, after the full request ran out of time. */
  lighter: boolean
}

/**
 * The routes for a request: those kept on the device, or the backend's when the traveller has just
 * asked. Nothing else calls the solver, neither a reload nor a link nor coming back to the screen.
 * A request that ran out of time is the one thing asked again by itself, once, with less to work out.
 */
export function usePlan(submitted: Submitted | null) {
  const [attempt, setAttempt] = useState<Attempt | null>(null)
  const queryClient = useQueryClient()
  const asked = usePlanner((s) => s.asked)
  const kept = useBuilt((s) =>
    submitted ? s.built.find((b) => b.id === planId(submitted))?.routes : undefined,
  )

  const solve = async (request: ItineraryRequest, lighter: boolean, signal: AbortSignal) => {
    const travel: Travel = request.transit ? 'transit' : 'walking'
    const { city } = request
    const startedAt = Date.now()
    setAttempt({ startedAt, city, travel, lighter })
    const routes = toRoutes(await solveItinerary(request, signal))
    if (!lighter) {
      useSolveTimes.getState().record(timesKey(city, travel), (Date.now() - startedAt) / 1000)
    }
    return routes
  }

  // Whether places were asked for is not in the request, but a plan made with fewer places will not
  // do once they are.
  const queryKey = ['plan', submitted?.request, (submitted?.must.length ?? 0) > 0]
  const plan = useQuery({
    queryKey,
    enabled: submitted !== null && (asked || kept !== undefined),
    initialData: kept,
    queryFn: async ({ signal }): Promise<Route[]> => {
      const asking = submitted as Submitted
      const { request, must } = asking
      // Left while solving, the request is dropped, and with it the traveller's asking for it.
      // Later, so that a screen that only remounts has taken the query up again.
      signal.addEventListener('abort', () =>
        setTimeout(() => {
          const query = queryClient.getQueryCache().find({ queryKey, exact: true })
          if (!query?.getObserversCount()) usePlanner.getState().settle()
        }),
      )
      try {
        let routes: Route[]
        try {
          routes = await solve(request, false, signal)
        } catch (error) {
          const timedOut = error instanceof ApiError && error.isTimeout
          const lighter = timedOut && !signal.aborted ? lighterRequest(request, must.length) : null
          if (!lighter) throw error
          routes = await solve(lighter, true, signal)
        }
        if (routes.length > 0) useBuilt.getState().keep(asking, routes)
        return routes
      } finally {
        if (!signal.aborted) usePlanner.getState().settle()
      }
    },
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 30 * 60_000,
    retry: false,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
  /** No routes, and none on the way: the traveller has to ask for them. */
  const unasked = !plan.data && !plan.isError && !asked && plan.fetchStatus === 'idle'
  return { plan, attempt, unasked }
}
