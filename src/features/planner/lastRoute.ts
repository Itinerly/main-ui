import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { useAreas } from '@/features/area'
import type { Plan } from '@/features/itinerary'
import { type PlanSearch, planSearchSchema } from './search'

/** A route the traveller opened, with all it takes to show it again without solving. */
export interface LastRoute {
  search: PlanSearch
  plan: Plan
  /** The route in the plan: `Alternative.id`. */
  alt: string
  name: string
}

interface LastRouteState {
  last: LastRoute | null
  remember: (route: LastRoute) => void
}

/** Saving can fail (storage full or blocked). Then there is only no last route next time. */
const storage = createJSONStorage<Pick<LastRouteState, 'last'>>(() => ({
  getItem: (key) => localStorage.getItem(key),
  setItem: (key, value) => {
    try {
      localStorage.setItem(key, value)
    } catch {
      localStorage.removeItem(key)
    }
  },
  removeItem: (key) => localStorage.removeItem(key),
}))

/** What was saved, if it can still be shown: an older version of the app may have written it. */
function readable(saved: unknown): LastRoute | null {
  const last = (saved as Partial<LastRouteState> | undefined)?.last
  if (!last || !planSearchSchema.safeParse(last.search).success) return null
  return last.plan?.alternatives?.some(({ id }) => id === last.alt) ? last : null
}

/**
 * The last route opened, remembered across visits on this device. Read from storage at startup
 * (`useLastRouteStore.persist.rehydrate()` in main.tsx), not on import.
 */
export const useLastRouteStore = create<LastRouteState>()(
  persist((set) => ({ last: null, remember: (last) => set({ last }) }), {
    name: 'itinerly-last-route',
    storage,
    // Raise it when `Plan` or `PlanSearch` changes shape, so that a route saved before is dropped,
    // not misread.
    version: 3,
    migrate: () => ({ last: null }),
    skipHydration: true,
    partialize: ({ last }) => ({ last }),
    merge: (saved, current) => ({ ...current, last: readable(saved) }),
  }),
)

/** The last route opened, or null when there is none or its city is no longer served. */
export function useLastRoute(): LastRoute | null {
  const areas = useAreas()
  const last = useLastRouteStore((s) => s.last)
  return last && areas.some(({ slug }) => slug === last.search.area) ? last : null
}
