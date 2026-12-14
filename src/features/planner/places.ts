import type { Poi } from '@/api'
import { CATEGORIES, poiName } from '@/features/pois'
import { type PlacePick, type PlacePicks, type PlanSearch, same } from './search'
import { useDraft, usePlanner } from './store'

/** Places picked by hand, and whether the trip's other rules allow them. */

type Rules = Pick<PlanSearch, 'interests' | 'wheelchair'>

const NO_ACCESS = {
  yes: null,
  limited: 'Wheelchair access is limited',
  no: 'Not wheelchair accessible',
} as const

/**
 * Why the trip's rules leave this place out, or null when they do not. The same checks as the
 * backend's, which refuses a plan whose must-visit place breaks one.
 */
export function ruledOut(poi: Poi, { interests, wheelchair }: Rules): string | null {
  const never = poi.categories.find((category) => interests[category] === 'never')
  if (never) return `"${CATEGORIES[never].label}" is set to never`
  if (!wheelchair) return null
  const access = poi.attributes.wheelchair
  return access ? NO_ACCESS[access] : 'Wheelchair access is not confirmed'
}

export function placesPicked(places: PlacePicks, pick: PlacePick): string[] {
  return Object.keys(places).filter((id) => places[id] === pick)
}

export function placeName(id: string, pois: Poi[]): string {
  const poi = pois.find((p) => p.id === id)
  return poi ? poiName(poi) : 'Unknown place'
}

/** Why a must-visit place cannot be visited, by place id. Empty until the places have loaded. */
export function mustVisitConflicts(
  search: Rules & Pick<PlanSearch, 'places'>,
  pois: Poi[] | undefined,
): Record<string, string> {
  const conflicts: Record<string, string> = {}
  if (!pois) return conflicts
  for (const id of placesPicked(search.places, 'must')) {
    const poi = pois.find((p) => p.id === id)
    const reason = poi ? ruledOut(poi, search) : 'This place is no longer listed'
    if (reason) conflicts[id] = reason
  }
  return conflicts
}

export function conflictTitle(count: number): string {
  return count === 1
    ? 'A must-visit place does not fit your preferences'
    : `${count} must-visit places do not fit your preferences`
}

const samePicks = (a: PlacePicks, b: PlacePicks) =>
  Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((id) => a[id] === b[id])

/**
 * Picking places, from their cards or by name. They change the form, or while a plan is on the map,
 * that plan: there they wait beside it, so that several can be picked before it is solved again.
 */
export function usePlacePicks() {
  const draft = useDraft()
  const updateDraft = usePlanner((s) => s.updateDraft)
  const plan = usePlanner((s) => s.active?.search ?? null)
  const picks = usePlanner((s) => s.picks)
  const setPicks = usePlanner((s) => s.setPicks)
  // Those made on another plan say nothing about this one.
  const places = plan && picks && same(picks.on, plan) ? picks.places : plan?.places
  const settings = plan && places ? { ...plan, places } : draft

  return {
    /** The plan's or the form's settings, with the picks made so far. */
    settings,
    /** Whether the results no longer match the picks. */
    changed: plan !== null && !samePicks(settings.places, plan.places),
    pick: (id: string, pick: PlacePick | null) => {
      const { [id]: _old, ...rest } = settings.places
      const next = pick ? { ...rest, [id]: pick } : rest
      if (plan) setPicks({ on: plan, places: next })
      else updateDraft({ places: next })
    },
    undo: () => setPicks(null),
  }
}
