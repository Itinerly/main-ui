import { useAreaStore } from '@/features/area'
import { usePlaceSearch } from '@/features/pois'
import { usePlanner } from './store'

/**
 * Plan in another city. The form, the plan on the map and Explore's search belong to the old one
 * (its points, its places), so they go. Picking the same city again changes nothing.
 */
export function switchArea(slug: string) {
  const { slug: current, pick } = useAreaStore.getState()
  if (slug === current) return
  usePlanner.getState().startOver()
  usePlaceSearch.getState().setTyped('')
  pick(slug)
}
