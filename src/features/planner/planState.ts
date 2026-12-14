import { ApiError } from '@/api'
import type { Plan } from '@/features/itinerary'
import { placesPicked } from './places'
import { usePlanQuery } from './queries'
import type { PlanSearch } from './search'
import { usePlanner } from './store'

/** Why the must-visit places kept a plan from being made. */
export type Misfit =
  /** Each can be visited, but no route has the time for all of them. */
  | 'time'
  /** One of them cannot be visited at all: closed, or too far for the hours given. */
  | 'unreachable'

/** Where a plan that was asked for is. Its pages, the map and the phone's sheet all go by this. */
export type PlanState =
  | { status: 'solving' }
  | { status: 'failed'; error: Error }
  | { status: 'misfit'; misfit: Misfit }
  /** Without any routes when none fits the settings. */
  | { status: 'solved'; plan: Plan }

/**
 * The state of a plan, from its query. The backend says in two ways that the must-visit places do
 * not fit: no routes at all, or a refusal (a 422 that is not about a field of the request).
 */
export function planState(
  { places }: Pick<PlanSearch, 'places'>,
  { data, error }: { data: Plan | undefined; error: Error | null },
): PlanState {
  const hasMusts = placesPicked(places, 'must').length > 0
  if (error) {
    return hasMusts && error instanceof ApiError && error.isUnplannable
      ? { status: 'misfit', misfit: 'unreachable' }
      : { status: 'failed', error }
  }
  if (!data) return { status: 'solving' }
  return hasMusts && data.alternatives.length === 0
    ? { status: 'misfit', misfit: 'time' }
    : { status: 'solved', plan: data }
}

/** The plan on the map, what is open of it, and its state. All null while one is being set up. */
export function useActivePlan() {
  const active = usePlanner((s) => s.active)
  const query = usePlanQuery(active?.search ?? null)
  const state = active && planState(active.search, query)
  return { active, state, plan: state?.status === 'solved' ? state.plan : null }
}
