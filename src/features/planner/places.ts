import type { Poi } from '@/api'
import { poiName } from '@/features/pois'
import { type PlacePick, type PlacePicks, same } from './search'
import { useDraft, usePlanner } from './store'

/** Places picked by hand. */

export function placesPicked(places: PlacePicks, pick: PlacePick): string[] {
  return Object.keys(places).filter((id) => places[id] === pick)
}

export function placeName(id: string, pois: Poi[]): string {
  const poi = pois.find((p) => p.id === id)
  return poi ? poiName(poi) : 'Unknown place'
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
