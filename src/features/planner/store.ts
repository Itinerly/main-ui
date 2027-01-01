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
  /** Null until the traveller picks one: then `dayOf` says which it is. */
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
  travel: Travel
  must: PlaceRef[]
  avoid: PlaceRef[]
}

export const DEFAULT_DRAFT: Draft = {
  citySlug: '',
  interests: [],
  day: null,
  date: '',
  startTime: '10:00',
  endTime: '16:00',
  startPoint: null,
  endPoint: null,
  travel: 'walking',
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
  submit: (submitted: Submitted) => void
  /** Begin a trip in a city: the form starts over, with the city's first start point. */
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
      submit: (submitted) => set({ submitted }),
      startTrip: (city) =>
        set({
          submitted: null,
          draft: { ...DEFAULT_DRAFT, citySlug: city.slug, startPoint: city.startPoints[0] ?? null },
        }),
      update: (changes) => set((state) => ({ draft: { ...state.draft, ...changes } })),
    }),
    {
      name: 'itinerly-draft',
      storage: createJSONStorage(() => sessionStorage),
      skipHydration: true,
      // A draft kept by an older build lacks new fields: fill them from the defaults.
      merge: (kept, current) => ({
        ...current,
        ...(kept as Partial<PlannerState>),
        draft: { ...current.draft, ...(kept as Partial<PlannerState>).draft },
      }),
    },
  ),
)
