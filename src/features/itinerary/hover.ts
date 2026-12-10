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

interface StopHoverState {
  /** The open route's place under the cursor, in the sidebar or on the map. */
  id: string | null
  /** Where the hover started: the map only centres itself on hovers from the list. */
  source: 'list' | 'map' | null
  set: (id: string, source: 'list' | 'map') => void
  /** Clear it, but only if this source set it, so a late leave never wipes a newer hover. */
  clear: (source: 'list' | 'map') => void
}

/** Which place of the open route is hovered, shared by its timeline and its map markers. */
export const useStopHover = create<StopHoverState>((set, get) => ({
  id: null,
  source: null,
  set: (id, source) => set({ id, source }),
  clear: (source) => {
    if (get().source === source) set({ id: null, source: null })
  },
}))
