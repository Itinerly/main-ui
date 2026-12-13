import type { LngLat } from '@/features/map'

/** Points looked at along a route: close enough together to tell two streets apart. */
const SAMPLES = 200
/** How far a letter stays from another route's line: just enough not to cover it. */
const MIN_CLEAR_PX = 14

export interface LetterSpot {
  position: LngLat
  /** The closest point of any other route. Null when there is no other route. */
  nearest: LngLat | null
}

const lengthOf = ([a, b]: [LngLat, LngLat]) => Math.hypot(b[0] - a[0], b[1] - a[1])

/** Points spread evenly along a route's legs. */
function sample(paths: LngLat[][]): LngLat[] {
  const segments = paths.flatMap((path) =>
    path.slice(1).map((point, i): [LngLat, LngLat] => [path[i] as LngLat, point]),
  )
  const step = segments.reduce((sum, segment) => sum + lengthOf(segment), 0) / SAMPLES
  if (step === 0) return []
  const points: LngLat[] = []
  let next = step / 2
  for (const segment of segments) {
    const [a, b] = segment
    const length = lengthOf(segment)
    for (; next <= length; next += step) {
      const t = next / length
      points.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
    }
    next -= length
  }
  return points
}

/**
 * Where each route's letter can go, by the route's id: on its own line, farthest from every other
 * route first, as routes often share streets. `routes` has the path of every leg.
 */
export function letterSpots(routes: Map<string, LngLat[][]>): Map<string, LetterSpot[]> {
  const sampled = [...routes].map(([id, paths]) => ({ id, points: sample(paths) }))
  // A degree of longitude is shorter than one of latitude away from the equator.
  const lonScale = Math.cos(((sampled[0]?.points[0]?.[1] ?? 0) * Math.PI) / 180)

  return new Map(
    sampled.map(({ id, points }) => {
      const others = sampled.filter((other) => other.id !== id).flatMap((other) => other.points)
      const ranked = points.map((position) => {
        let nearest: LngLat | null = null
        let distance = Number.POSITIVE_INFINITY
        for (const other of others) {
          const d = Math.hypot((other[0] - position[0]) * lonScale, other[1] - position[1])
          if (d < distance) [distance, nearest] = [d, other]
        }
        return { position, nearest, distance }
      })
      ranked.sort((a, b) => (a.distance === b.distance ? 0 : b.distance - a.distance))
      return [id, ranked.map(({ position, nearest }) => ({ position, nearest }))]
    }),
  )
}

/** The best spot in sight, or null where the route only runs along others, or is out of sight. */
export function pickSpot(
  spots: LetterSpot[],
  isInSight: (position: LngLat) => boolean,
  distancePx: (a: LngLat, b: LngLat) => number,
): LngLat | null {
  const best = spots.find(({ position }) => isInSight(position))
  if (!best) return null
  const clear = !best.nearest || distancePx(best.position, best.nearest) >= MIN_CLEAR_PX
  return clear ? best.position : null
}
