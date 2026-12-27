import { useEffect, useState } from 'react'
import type { Attempt } from './queries'
import { typicalSeconds, useSolveTimes } from './solveTimes'

/** What a solve is taken to need until this device has seen one. */
const FIRST_GUESS_SECONDS = 45

export interface Progress {
  elapsedSeconds: number
  /** Null when there is nothing to estimate from, or the estimate has run out. */
  secondsLeft: number | null
  /** Longer than it was expected to take. */
  late: boolean
  /** 0 to 1, never reaching 1: only the answer itself ends it. */
  fraction: number
  /** The first try ran out of time, and a smaller one is under way. */
  lighter: boolean
}

export function progressOf(
  elapsedSeconds: number,
  typical: number | null,
  lighter = false,
): Progress {
  const expected = Math.max(1, typical ?? FIRST_GUESS_SECONDS)
  const passed = elapsedSeconds / expected
  const late = passed >= 1
  return {
    elapsedSeconds,
    // To the next five seconds: a guess counted down by the second would look exact.
    secondsLeft: typical === null || late ? null : Math.ceil((expected - elapsedSeconds) / 5) * 5,
    late,
    // Steady up to 90% at the expected time, then ever slower.
    fraction: late ? 0.9 + 0.09 * (1 - 1 / passed) : 0.9 * passed,
    lighter,
  }
}

/** How far the solve under way is, by the clock. */
export function useProgress(attempt: Attempt | null): Progress {
  const seconds = useSolveTimes((s) => s.seconds)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const elapsed = attempt ? Math.max(0, Math.floor((now - attempt.startedAt) / 1000)) : 0
  const typical = attempt ? typicalSeconds(seconds[attempt.travel]) : null
  // Past times are of full solves: they say nothing about a lighter one.
  return progressOf(elapsed, attempt?.lighter ? null : typical, attempt?.lighter)
}
