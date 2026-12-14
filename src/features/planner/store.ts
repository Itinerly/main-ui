import { useMemo } from 'react'
import { create } from 'zustand'
import { useArea } from '@/features/area'
import { type DayPoint, dayOfTrip, editDays, tripDates } from './days'
import { type DaySettings, defaultSearch, type PlacePicks, type PlanSearch, same } from './search'

interface ActivePlan {
  search: PlanSearch
  focusedId: string | null
  /** The day picked on the page, or null for all of them. An open route always has one. */
  day: number | null
}

interface PlannerState {
  /** What the user changed in the form, with or without mistakes. Survives leaving for Explore. */
  draft: Partial<PlanSearch>
  updateDraft: (patch: Partial<PlanSearch>) => void
  resetDraft: () => void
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
  /** Set a plan up again. The places picked on the one shown come along to the form. */
  clearPlan: () => void
  /** The places as picked on a plan's results, until it is planned again: all of them, and where. */
  picks: { on: PlanSearch; places: PlacePicks } | null
  setPicks: (picks: PlannerState['picks']) => void

  /** Forget the form, the plan on the map and the last page. */
  startOver: () => void

  /** The last /plan page visited, so the Plan tab returns exactly there. */
  lastHref: string
  setLastHref: (href: string) => void
}

export const usePlanner = create<PlannerState>((set, get) => ({
  draft: {},
  updateDraft: (patch) => set((s) => ({ draft: { ...s.draft, ...patch } })),
  resetDraft: () =>
    set({ draft: {}, picks: null, draftDay: null, draftPoint: 'start', draftEndOpen: false }),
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
  clearPlan: () => {
    const { active, picks } = get()
    if (active && picks && same(picks.on, active.search)) {
      get().updateDraft({ ...active.search, places: picks.places })
      set({ picks: null })
    }
    set({ active: null })
  },
  picks: null,
  setPicks: (picks) => set({ picks }),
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

/** The form's days, and editing the picked one (`day`), or every day at once while that is null. */
export function useDraftDays() {
  const { date, days } = useDraft()
  const draftDay = usePlanner((s) => s.draftDay)
  const updateDraft = usePlanner((s) => s.updateDraft)
  const day = dayOfTrip(draftDay, days.length)
  return {
    days,
    dates: tripDates({ date, days }),
    day,
    edit: (patch: Partial<DaySettings>) => updateDraft({ days: editDays(days, day, patch) }),
  }
}
