import type { PoiSummary } from '@/api'
import type { LngLat } from '@/features/map'

/**
 * The routes drawn on the map while the solver works. They go along real streets between real places
 * near the start, but the app makes them up: the solver tells nothing until it is done.
 */

const STOPS = 5
/** Places this many, nearest first, are drawn and joined. */
const CANDIDATES = 24
/** Farther places would zoom the map out until its tiles have no small streets. */
const NEAR_METERS = 2500

const squared = ([ax, ay]: LngLat, [bx, by]: LngLat) => {
  // Good enough for ordering within a city: a degree of longitude is shorter than one of latitude.
  const dx = (ax - bx) * Math.cos((ay * Math.PI) / 180)
  return dx * dx + (ay - by) ** 2
}

/** The places nearest the start, of the kinds asked for when there are enough of those. */
export function candidates(pois: PoiSummary[], start: LngLat, categories: string[]): LngLat[] {
  const liked = pois.filter((p) => p.categories.some((c) => categories.includes(c)))
  const nearest = (liked.length >= STOPS ? liked : pois)
    .map((p): LngLat => [p.location.lon, p.location.lat])
    .sort((a, b) => squared(a, start) - squared(b, start))
    .slice(0, CANDIDATES)
  const near = nearest.filter((p) => Math.sqrt(squared(p, start)) * 111_320 <= NEAR_METERS)
  return near.length >= STOPS ? near : nearest.slice(0, STOPS)
}

/** Start, a few of the places in a sensible order, and end; another `round` takes others. */
export function sketchStops(places: LngLat[], start: LngLat, end: LngLat, round: number): LngLat[] {
  if (places.length === 0) return []
  const left: LngLat[] = []
  // A stride that shares no factor with most lengths, so that rounds differ and places do not repeat.
  for (let i = 0; i < Math.min(STOPS, places.length); i++) {
    const place = places[(round * 3 + i * 7) % places.length] as LngLat
    if (!left.includes(place)) left.push(place)
  }
  const line = [start]
  while (left.length > 0) {
    const here = line.at(-1) as LngLat
    left.sort((a, b) => squared(a, here) - squared(b, here))
    line.push(left.shift() as LngLat)
  }
  return [...line, end]
}

/** The beginning of a line, `fraction` (0 to 1) of its length long. */
export function partOf(line: LngLat[], fraction: number): LngLat[] {
  const [first] = line
  if (!first) return []
  const lengths = line.slice(1).map((point, i) => Math.sqrt(squared(line[i] as LngLat, point)))
  let left = lengths.reduce((sum, l) => sum + l, 0) * Math.min(1, Math.max(0, fraction))
  const part = [first]
  for (const [i, length] of lengths.entries()) {
    const from = line[i] as LngLat
    const to = line[i + 1] as LngLat
    if (length > left) {
      const share = left / length
      part.push([from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share])
      break
    }
    part.push(to)
    left -= length
  }
  return part
}
