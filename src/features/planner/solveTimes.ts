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

interface SolveTimesState {
  /** Seconds, newest last. Transit takes longer to route than walking, so each has its own. */
  seconds: Record<Travel, number[]>
  record: (travel: Travel, seconds: number) => void
}

/**
 * How long the last solves took on this device. The backend reports no progress, so this is what
 * the time left is estimated from.
 */
export const useSolveTimes = create<SolveTimesState>()(
  persist(
    (set) => ({
      seconds: { walking: [], transit: [] },
      record: (travel, seconds) =>
        set((state) => ({
          seconds: {
            ...state.seconds,
            [travel]: [...state.seconds[travel], seconds].slice(-KEPT),
          },
        })),
    }),
    {
      name: 'itinerly-solve-times',
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
    },
  ),
)
