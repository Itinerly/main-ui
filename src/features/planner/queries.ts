import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { solveItinerary } from '@/api'
import { useArea } from '@/features/area'
import { toPlan } from '@/features/itinerary'
import { toRequest } from './request'
import type { PlanSearch } from './search'
import { usePlanner } from './store'

const planKey = (areaSlug: string, search: PlanSearch | null) => ['plan', areaSlug, search]

/**
 * The solved plan for these settings. The settings are the cache key, so going back,
 * refreshing a page or opening Explore never runs the solver twice for the same plan.
 */
export function usePlanQuery(search: PlanSearch | null) {
  const area = useArea()
  return useQuery({
    queryKey: planKey(area.slug, search),
    queryFn: async ({ signal }) => {
      if (!search) throw new Error('usePlanQuery ran without settings')
      return toPlan(await solveItinerary(toRequest(search, area), signal))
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
  const area = useArea()
  const queryClient = useQueryClient()
  const clearPlan = usePlanner((s) => s.clearPlan)
  return useCallback(
    (search: PlanSearch) => {
      clearPlan()
      void queryClient.cancelQueries({ queryKey: planKey(area.slug, search) })
    },
    [area.slug, queryClient, clearPlan],
  )
}
