import { hashKey, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { ApiError, type Area, solveItinerary, solveMultiDayItinerary } from '@/api'
import { useArea } from '@/features/area'
import { type Plan, toMultiDayPlan, toPlan } from '@/features/itinerary'
import { type LastRoute, useLastRouteStore } from './lastRoute'
import { isTripRequest, toMultiDayRequest, toRequest } from './request'
import type { PlanSearch } from './search'
import { usePlanner } from './store'

/** Where a plan is kept in the query cache. */
export const planKey = (search: PlanSearch | null) => ['plan', search]

async function solve(search: PlanSearch, area: Area, signal: AbortSignal): Promise<Plan> {
  return isTripRequest(search)
    ? toMultiDayPlan(await solveMultiDayItinerary(toMultiDayRequest(search, area), signal))
    : toPlan(await solveItinerary(toRequest(search, area), signal))
}

/** The plan saved with the last route, if it was solved for these settings. */
function savedPlan(search: PlanSearch): Plan | null {
  const { last } = useLastRouteStore.getState()
  return last && hashKey(planKey(last.search)) === hashKey(planKey(search)) ? last.plan : null
}

/**
 * The solved plan for these settings. The settings are the cache key, so going back,
 * refreshing a page or opening Explore never runs the solver twice for the same plan.
 */
export function usePlanQuery(search: PlanSearch | null) {
  const area = useArea()
  return useQuery({
    queryKey: planKey(search),
    queryFn: async ({ signal }) => {
      if (!search) throw new Error('usePlanQuery ran without settings')
      try {
        return await solve(search, area, signal)
      } catch (error) {
        // Reloading the open route without a connection must not lose it.
        const saved = error instanceof ApiError && error.status === 0 ? savedPlan(search) : null
        if (!saved) throw error
        return saved
      }
    },
    enabled: search !== null,
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 30 * 60_000,
    retry: false,
  })
}

/** True while the plan on the map is still being solved, before it has any answer. */
export function usePlanSolving(): boolean {
  const active = usePlanner((s) => s.active)
  const { data, fetchStatus } = usePlanQuery(active?.search ?? null)
  return fetchStatus === 'fetching' && data === undefined
}

/** Stop solving a plan and stop showing it. Planning it again starts from scratch. */
export function useCancelPlan() {
  const queryClient = useQueryClient()
  const clearPlan = usePlanner((s) => s.clearPlan)
  return useCallback(
    (search: PlanSearch) => {
      clearPlan()
      void queryClient.cancelQueries({ queryKey: planKey(search) })
    },
    [queryClient, clearPlan],
  )
}

/**
 * Puts a remembered plan where a solved one would be, so that opening it does not solve it again.
 * Only when asked to: any other way to the same settings gets a fresh answer.
 */
export function useRestorePlan() {
  const queryClient = useQueryClient()
  return useCallback(
    ({ search, plan }: LastRoute) => {
      queryClient.setQueryData<Plan>(planKey(search), (solved) => solved ?? plan)
    },
    [queryClient],
  )
}
