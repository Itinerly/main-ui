import { useMemo } from 'react'
import { create } from 'zustand'
import { useArea } from '@/features/area'
import { type DayPoint, dayOfTrip } from './days'
import { defaultSearch, type PlanSearch } from './search'

interface ActivePlan {
  search: PlanSearch
  focusedId: string | null
  /** The day picked on the page, or null for all of them. An open route always has one. */
  day: number | null
}

interface PlannerState {
  /** What the user changed in the form, submitted or not. Survives leaving for Explore. */
  draft: Partial<PlanSearch>
  updateDraft: (patch: Partial<PlanSearch>) => void
  resetDraft: () => void
  /**
   * The plan the draft's place picks were last made on, or null when they were made on none. A
   * plan opened some other way, such as by a link, has not been changed by them.
   */
  pickedOn: PlanSearch | null
  /** Change the draft by picking places, on the plan on the map if there is one. */
  updatePicks: (search: PlanSearch) => void
  /** The day the form is editing, or null for all of them. The map's pins move its points. */
  draftDay: number | null
  selectDraftDay: (day: number | null) => void
  /**
   * The point a double-click on the map moves: the one last picked or moved. It is `end` with
   * no end set while the user is choosing one.
   */
  draftPoint: DayPoint
  selectDraftPoint: (point: DayPoint) => void
  /** Whether the form shows the end point though no end is set: the user asked for one. */
  draftEndOpen: boolean
  openDraftEnd: (open: boolean) => void

  /**
   * The plan on the map, or null while one is being set up, when the map has the draft's pins.
   * Every /plan page sets it. Explore leaves it alone, so both tabs show the same map.
   */
  active: ActivePlan | null
  showPlan: (search: PlanSearch, focusedId: string | null, day: number | null) => void
  clearPlan: () => void

  /** Forget the form, the plan on the map and the last page. */
  startOver: () => void

  /** The last /plan page visited, so the Plan tab returns exactly there. */
  lastHref: string
  setLastHref: (href: string) => void
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

export const usePlanner = create<PlannerState>((set, get) => ({
  draft: {},
  updateDraft: (patch) => set((s) => ({ draft: { ...s.draft, ...patch } })),
  resetDraft: () =>
    set({ draft: {}, pickedOn: null, draftDay: null, draftPoint: 'start', draftEndOpen: false }),
  pickedOn: null,
  updatePicks: (search) =>
    set((s) => ({
      draft: { ...s.draft, ...search },
      pickedOn: s.active?.search ?? s.pickedOn,
    })),
  draftDay: null,
  // Back to the start: the other day may have no end, and would seem to be choosing one.
  selectDraftDay: (draftDay) => set({ draftDay, draftPoint: 'start' }),
  draftPoint: 'start',
  selectDraftPoint: (draftPoint) => set({ draftPoint }),
  draftEndOpen: false,
  openDraftEnd: (open) => set({ draftEndOpen: open, draftPoint: open ? 'end' : 'start' }),

  active: null,
  showPlan: (search, focusedId, day) => {
    const next = { search, focusedId, day }
    if (!same(get().active, next)) set({ active: next })
  },
  clearPlan: () => set({ active: null }),
  startOver: () => {
    get().resetDraft()
    set({ active: null, lastHref: '/plan' })
  },

  lastHref: '/plan',
  setLastHref: (lastHref) => set({ lastHref }),
}))

/** The form's values: the area's defaults with the user's changes on top. */
export function useDraft(): PlanSearch {
  const area = useArea()
  const draft = usePlanner((s) => s.draft)
  return useMemo(() => ({ ...defaultSearch(area), ...draft }), [area, draft])
}

/** The day the form is editing, or null for all of them. */
export function useDraftDay(): number | null {
  const { days } = useDraft()
  return dayOfTrip(
    usePlanner((s) => s.draftDay),
    days.length,
  )
}
