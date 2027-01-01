import { useEffect, useState } from 'react'
import type { Attempt } from './queries'
import { expectedSeconds, timesKey, useSolveTimes } from './solveTimes'

/** A try with fewer places looks up about a quarter of the travel times. */
const LIGHTER_SHARE = 0.25

export interface Progress {
  elapsedSeconds: number
  /** Approximate. Null once the estimate has run out. */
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
  expectedSeconds: number,
  lighter = false,
): Progress {
  const expected = Math.max(1, expectedSeconds)
  const passed = elapsedSeconds / expected
  const late = passed >= 1
  return {
    elapsedSeconds,
    // To the next five seconds: a guess counted down by the second would look exact.
    secondsLeft: late ? null : Math.ceil((expected - elapsedSeconds) / 5) * 5,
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
  if (!attempt) return progressOf(0, expectedSeconds('', undefined))
  const elapsed = Math.max(0, Math.floor((now - attempt.startedAt) / 1000))
  const { city, travel, lighter } = attempt
  // Past times are of full builds: a lighter one takes only a share of that.
  const expected = expectedSeconds(city, seconds[timesKey(city, travel)])
  return progressOf(elapsed, lighter ? expected * LIGHTER_SHARE : expected, lighter)
}
