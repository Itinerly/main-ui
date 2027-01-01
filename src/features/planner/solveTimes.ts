import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Travel } from './store'

/** How many past solves an estimate is made from. */
const KEPT = 5

/** The middle of the past times, so that one slow solve does not spoil the estimate. */
export function typicalSeconds(times: number[]): number | null {
  const sorted = [...times].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)] ?? null
}

/**
 * Where an estimate starts until this device has built in the city: the seconds the routing calls of
 * one full plan took on dev on 1 January 2027, services warm. Not whole builds.
 */
const MEASURED_SECONDS: Record<string, number> = {
  gdansk: 66,
  poznan: 98,
  krakow: 108,
  wroclaw: 139,
  roma: 145,
  barcelona: 189,
}
/** For a city nobody has measured. */
const UNMEASURED_SECONDS = 120

/** What a build in the city is expected to take: as the last ones here did, or as measured. */
export const expectedSeconds = (city: string, times: number[] | undefined): number =>
  typicalSeconds(times ?? []) ?? MEASURED_SECONDS[city] ?? UNMEASURED_SECONDS

/** Builds in different cities, or by different ways of getting around, take different times. */
export const timesKey = (city: string, travel: Travel): string => `${city}:${travel}`

interface SolveTimesState {
  /** Seconds, newest last, under `timesKey`. */
  seconds: Record<string, number[]>
  record: (key: string, seconds: number) => void
}

/**
 * How long the last solves took on this device. The backend reports no progress, so this is what
 * the time left is estimated from.
 */
export const useSolveTimes = create<SolveTimesState>()(
  persist(
    (set) => ({
      seconds: {},
      record: (key, seconds) =>
        set((state) => ({
          seconds: {
            ...state.seconds,
            [key]: [...(state.seconds[key] ?? []), seconds].slice(-KEPT),
          },
        })),
    }),
    {
      name: 'itinerly-build-times',
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
    },
  ),
)
