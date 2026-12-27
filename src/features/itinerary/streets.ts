import type { LngLat } from '@/features/map'

/**
 * A street network made from the lines the basemap draws, to find ways along real streets while the
 * solver works. Map tiles are for drawing, not for routing: streets are cut at tile edges and
 * simplified, and one-way signs and steps are unknown. So it is good for a picture and nothing else.
 */
export interface Streets {
  points: LngLat[]
  /** For each point, the points next to it and how far they are, in metres. */
  next: { to: number; meters: number }[][]
}

const METERS_PER_DEGREE = 111_320
/** Points closer than about this are one: it joins streets that tiles or simplifying took apart. */
const CELL_METERS = 10
/** A street's end meets another street up to this many cells away. */
const REACH_CELLS = 2
/** Long stretches get points in between, so that a street ending halfway along one can meet it. */
const STEP_METERS = 20

function meters([aLon, aLat]: LngLat, [bLon, bLat]: LngLat): number {
  const dx = (aLon - bLon) * Math.cos((aLat * Math.PI) / 180)
  return Math.hypot(dx, aLat - bLat) * METERS_PER_DEGREE
}

/** The largest connected part of the network the lines make, or null when there are none. */
export function buildStreets(lines: LngLat[][]): Streets | null {
  const latitude = lines[0]?.[0]?.[1]
  if (latitude === undefined) return null
  const cellLat = CELL_METERS / METERS_PER_DEGREE
  const cellLon = cellLat / Math.cos((latitude * Math.PI) / 180)

  const points: LngLat[] = []
  const next: Map<number, number>[] = []
  const cells = new Map<string, number>()
  const cellOf = ([lon, lat]: LngLat) => [Math.round(lon / cellLon), Math.round(lat / cellLat)]
  const pointAt = (at: LngLat): number => {
    const key = cellOf(at).join()
    const known = cells.get(key)
    if (known !== undefined) return known
    cells.set(key, points.length)
    next.push(new Map())
    return points.push(at) - 1
  }
  const join = (a: number, b: number) => {
    if (a === b) return
    const length = meters(points[a] as LngLat, points[b] as LngLat)
    next[a]?.set(b, length)
    next[b]?.set(a, length)
  }

  const ends: number[] = []
  for (const line of lines) {
    let before: number | null = null
    line.forEach((to, i) => {
      const from = line[i - 1] ?? to
      const steps = Math.max(1, Math.ceil(meters(from, to) / STEP_METERS))
      for (let step = 1; step <= steps; step++) {
        const share = step / steps
        const at = pointAt([
          from[0] + (to[0] - from[0]) * share,
          from[1] + (to[1] - from[1]) * share,
        ])
        if (before !== null) join(before, at)
        else ends.push(at)
        before = at
      }
    })
    if (before !== null) ends.push(before)
  }
  for (const end of ends) {
    const [x = 0, y = 0] = cellOf(points[end] as LngLat)
    for (let dx = -REACH_CELLS; dx <= REACH_CELLS; dx++) {
      for (let dy = -REACH_CELLS; dy <= REACH_CELLS; dy++) {
        const near = cells.get(`${x + dx},${y + dy}`)
        if (near !== undefined) join(end, near)
      }
    }
  }

  // Keep the largest part only: from a courtyard joined to nothing there is no way anywhere.
  const seen = new Set<number>()
  let largest: number[] = []
  for (let first = 0; first < points.length; first++) {
    if (seen.has(first)) continue
    seen.add(first)
    const part = [first]
    for (const at of part) {
      for (const to of next[at]?.keys() ?? []) {
        if (seen.has(to)) continue
        seen.add(to)
        part.push(to)
      }
    }
    if (part.length > largest.length) largest = part
  }
  const renumbered = new Map(largest.map((old, i) => [old, i]))
  return {
    points: largest.map((old) => points[old] as LngLat),
    next: largest.map((old) =>
      [...(next[old] ?? [])].map(([to, length]) => ({
        to: renumbered.get(to) as number,
        meters: length,
      })),
    ),
  }
}

function nearest({ points }: Streets, to: LngLat): number {
  let best = 0
  let least = Number.POSITIVE_INFINITY
  points.forEach((point, i) => {
    const away = meters(point, to)
    if (away < least) {
      least = away
      best = i
    }
  })
  return best
}

/** The shortest way along the streets between the points nearest to `a` and `b` (Dijkstra). */
export function wayBetween(streets: Streets, a: LngLat, b: LngLat): LngLat[] {
  const from = nearest(streets, a)
  const goal = nearest(streets, b)
  const best = new Map([[from, 0]])
  const cameFrom = new Map<number, number>()
  // A binary heap of what to visit, nearest first.
  const heap: { at: number; far: number }[] = [{ at: from, far: 0 }]
  const farAt = (i: number) => heap[i]?.far ?? Number.POSITIVE_INFINITY
  const swap = (i: number, j: number) => {
    const held = heap[i] as (typeof heap)[number]
    heap[i] = heap[j] as (typeof heap)[number]
    heap[j] = held
  }
  const push = (at: number, far: number) => {
    let i = heap.push({ at, far }) - 1
    while (i > 0 && farAt(i) < farAt((i - 1) >> 1)) {
      swap(i, (i - 1) >> 1)
      i = (i - 1) >> 1
    }
  }
  const pop = () => {
    swap(0, heap.length - 1)
    const top = heap.pop()
    for (let i = 0; ; ) {
      const child = farAt(2 * i + 2) < farAt(2 * i + 1) ? 2 * i + 2 : 2 * i + 1
      if (farAt(child) >= farAt(i)) return top
      swap(i, child)
      i = child
    }
  }

  while (heap.length > 0) {
    const here = pop()
    if (!here || here.at === goal) break
    if (here.far > (best.get(here.at) ?? 0)) continue
    for (const { to, meters: length } of streets.next[here.at] ?? []) {
      const far = here.far + length
      if (far >= (best.get(to) ?? Number.POSITIVE_INFINITY)) continue
      best.set(to, far)
      cameFrom.set(to, here.at)
      push(to, far)
    }
  }
  const way: LngLat[] = []
  for (let at: number | undefined = goal; at !== undefined; at = cameFrom.get(at)) {
    way.push(streets.points[at] as LngLat)
  }
  return way.reverse()
}
