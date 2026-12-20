import { ApiError } from '@/api'
import type { Plan } from '@/features/itinerary'
import { placesPicked } from './places'
import { usePlanQuery } from './queries'
import type { PlanSearch } from './search'
import { usePlanner } from './store'

/** Where a plan that was asked for is. Its pages, the map and the phone's sheet all go by this. */
export type PlanState =
  | { status: 'solving' }
  | { status: 'failed'; error: Error }
  /** A must-visit place cannot be visited at all: closed, or too far for the hours given. */
  | { status: 'misfit' }
  /** Without any routes when none fits the settings. */
  | { status: 'solved'; plan: Plan }

/**
 * The state of a plan, from its query. The backend refuses a must-visit place that cannot be visited
 * with a 422 that is not about a field of the request. Ones that only do not all fit together are
 * left out of the routes, which say so (`Alternative.skipped`).
 */
export function planState(
  { places }: Pick<PlanSearch, 'places'>,
  { data, error }: { data: Plan | undefined; error: Error | null },
): PlanState {
  if (error) {
    const hasMusts = placesPicked(places, 'must').length > 0
    return hasMusts && error instanceof ApiError && error.isUnplannable
      ? { status: 'misfit' }
      : { status: 'failed', error }
  }
  return data ? { status: 'solved', plan: data } : { status: 'solving' }
}

/** The plan on the map, what is open of it, and its state. All null while one is being set up. */
export function useActivePlan() {
  const active = usePlanner((s) => s.active)
  const query = usePlanQuery(active?.search ?? null)
  const state = active && planState(active.search, query)
  return { active, state, plan: state?.status === 'solved' ? state.plan : null }
}
