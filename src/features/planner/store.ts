import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { ItineraryRequest } from '@/api'
import type { City, StartPoint } from '@/features/city'
import type { PlaceRef } from '@/features/places'
import type { InterestId } from './interests'

export type DayChoice = 'today' | 'tomorrow' | 'date'
export type Travel = 'walking' | 'transit'

/** What the traveller has said so far. */
export interface Draft {
  citySlug: string
  interests: InterestId[]
  /** Nothing about the trip is chosen for the traveller: null and '' are "not said yet". */
  day: DayChoice | null
  /** The date for `day: 'date'`, as `YYYY-MM-DD`. */
  date: string
  /** Wall-clock `HH:MM` in the city. */
  startTime: string
  /** Wall-clock `HH:MM` in the city, after the start and on the same date. */
  endTime: string
  startPoint: StartPoint | null
  /** Where the day ends when it is not where it started; null is back at the start. */
  endPoint: StartPoint | null
  travel: Travel | null
  must: PlaceRef[]
  avoid: PlaceRef[]
}

export const DEFAULT_DRAFT: Draft = {
  citySlug: '',
  interests: [],
  day: null,
  date: '',
  startTime: '',
  endTime: '',
  startPoint: null,
  endPoint: null,
  travel: null,
  must: [],
  avoid: [],
}

/** What was asked of the backend: the request, and the places the app picks routes by. */
export interface Submitted {
  request: ItineraryRequest
  /** What the traveller called the start and the end, for the timeline. */
  startName: string
  endName: string
  must: PlaceRef[]
  avoid: PlaceRef[]
}

interface PlannerState {
  draft: Draft
  submitted: Submitted | null
  /**
   * The traveller pressed the button for `submitted` and the solver has not answered. Only then may
   * it be called; it is not kept, so a reload never calls it.
   */
  asked: boolean
  submit: (submitted: Submitted) => void
  /** Show routes built before. */
  reopen: (submitted: Submitted) => void
  settle: () => void
  /** Begin a trip in a city: the form starts over, empty. */
  startTrip: (city: City) => void
  update: (changes: Partial<Draft>) => void
}

/**
 * The form's draft. It lives for the tab (a refresh keeps it), not longer: the one thing kept
 * on the device is the route the traveller saved (`savedRoute.ts`).
 */
export const usePlanner = create<PlannerState>()(
  persist(
    (set) => ({
      draft: DEFAULT_DRAFT,
      submitted: null,
      asked: false,
      submit: (submitted) => set({ submitted, asked: true }),
      reopen: (submitted) => set({ submitted, asked: false }),
      settle: () => set({ asked: false }),
      startTrip: (city) =>
        set({
          submitted: null,
          asked: false,
          draft: { ...DEFAULT_DRAFT, citySlug: city.slug },
        }),
      update: (changes) => set((state) => ({ draft: { ...state.draft, ...changes } })),
    }),
    {
      // A new name drops drafts kept with the old preselected values.
      name: 'itinerly-trip',
      storage: createJSONStorage(() => sessionStorage),
      skipHydration: true,
      partialize: ({ draft, submitted }) => ({ draft, submitted }),
      // A draft kept by an older build lacks new fields: fill them from the defaults.
      merge: (kept, current) => ({
        ...current,
        ...(kept as Partial<PlannerState>),
        draft: { ...current.draft, ...(kept as Partial<PlannerState>).draft },
      }),
    },
  ),
)
