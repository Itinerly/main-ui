import { useMemo } from 'react'
import { create } from 'zustand'
import { useCity } from '@/features/city'
import { defaultSearch, type PlanSearch } from './search'

interface ActivePlan {
  search: PlanSearch
  focusedId: string | null
  dayIndex: number
}

interface PlannerState {
  /** What the user changed in the form, submitted or not. Survives leaving for Explore. */
  draft: Partial<PlanSearch>
  updateDraft: (patch: Partial<PlanSearch>) => void
  resetDraft: () => void

  /** The plan drawn on the map. Stays drawn on every page until a new plan replaces it. */
  active: ActivePlan | null
  showPlan: (search: PlanSearch) => void
  focus: (id: string | null, dayIndex?: number) => void

  /** The last /plan page visited, so the Plan tab returns exactly there. */
  lastHref: string
  setLastHref: (href: string) => void
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

export const usePlanner = create<PlannerState>((set, get) => ({
  draft: {},
  updateDraft: (patch) => set((s) => ({ draft: { ...s.draft, ...patch } })),
  resetDraft: () => set({ draft: {} }),

  active: null,
  showPlan: (search) => {
    const current = get().active
    if (current && same(current.search, search)) return
    set({ active: { search, focusedId: null, dayIndex: 0 } })
  },
  focus: (focusedId, dayIndex = 0) => {
    const current = get().active
    if (!current || (current.focusedId === focusedId && current.dayIndex === dayIndex)) return
    set({ active: { ...current, focusedId, dayIndex } })
  },

  lastHref: '/plan',
  setLastHref: (lastHref) => set({ lastHref }),
}))

/** The form's values: the city's defaults with the user's changes on top. */
export function useDraft(): PlanSearch {
  const city = useCity()
  const draft = usePlanner((s) => s.draft)
  return useMemo(() => ({ ...defaultSearch(city), ...draft }), [city, draft])
}
