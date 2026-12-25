import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Route } from './model'

/** A route the traveller kept, with what the screens need to show it again without the backend. */
export interface SavedRoute {
  citySlug: string
  cityName: string
  timezone: string
  name: string
  /** Its place in the list it came from: picks its letter and colour. */
  index: number
  route: Route
  /** Where the day starts and ends; routes saved before these were kept have none. */
  startName?: string
  endName?: string
}

interface SavedRouteState {
  saved: SavedRoute | null
  save: (saved: SavedRoute) => void
}

/**
 * The last saved route, on this device and nowhere else (there are no accounts). Raise `version`
 * when `Route` changes shape, so an old one is dropped instead of misread.
 */
export const useSavedRoute = create<SavedRouteState>()(
  persist((set) => ({ saved: null, save: (saved) => set({ saved }) }), {
    name: 'itinerly-saved-route',
    version: 1,
    storage: createJSONStorage(() => localStorage),
    skipHydration: true,
  }),
)
