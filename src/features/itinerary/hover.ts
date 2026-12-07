import { create } from 'zustand'

interface HoverState {
  /** Alternatives under the cursor or keyboard focus. Several when map lines overlap. */
  ids: string[]
  /** Where the hover started; the list only scrolls itself when the map started it. */
  source: 'list' | 'map' | null
  set: (ids: string[], source: 'list' | 'map') => void
  clear: () => void
}

/** The one note both the cards and the map lines write to and read from. */
export const useHover = create<HoverState>((set) => ({
  ids: [],
  source: null,
  set: (ids, source) => set({ ids, source }),
  clear: () => set({ ids: [], source: null }),
}))
