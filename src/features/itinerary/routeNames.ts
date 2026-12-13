import { useMemo } from 'react'
import type { Poi, PoiCategory } from '@/api'
import { byPopularity, usePois } from '@/features/pois'
import type { Alternative } from './model'

/** How much less walking earns a route its name; below this the difference does not matter. */
const MIN_WALKING_SAVED_MINUTES = 5

const placesOf = (alternative: Alternative) =>
  alternative.days.flatMap((day) => day.stops).filter((stop) => stop.kind === 'place')

/**
 * A name for each route, by its id: the first thing that is true of it and of no other route.
 * The solver gives routes no theme of their own, so this only says what came out. Names go by
 * the whole trip, so a route keeps its name whichever day is shown.
 */
export function routeNames(alternatives: Alternative[], pois: Poi[]): Map<string, string> {
  const categories = new Map(pois.map((poi) => [poi.id, poi.categories]))
  const count = (alternative: Alternative, category: PoiCategory) =>
    placesOf(alternative).filter((stop) => categories.get(stop.id)?.includes(category)).length
  const ranked = byPopularity(pois)

  const nameOf = (route: Alternative): string => {
    const others = alternatives.filter((other) => other !== route)
    const fallback = `Route ${route.number}`
    if (others.length === 0) return fallback

    const hasMost = (measure: (alternative: Alternative) => number) =>
      others.every((other) => measure(route) > measure(other))

    if (hasMost((a) => a.totals.places)) return 'Most sights'
    if (
      others.every(
        (other) =>
          other.totals.walkingMinutes - route.totals.walkingMinutes >= MIN_WALKING_SAVED_MINUTES,
      )
    )
      return 'Least walking'
    if (hasMost((a) => count(a, 'park_garden'))) return 'Most parks'
    if (hasMost((a) => count(a, 'museum'))) return 'Most museums'

    // Otherwise its best-known place that no other route visits.
    const elsewhere = new Set(others.flatMap(placesOf).map((stop) => stop.id))
    const own = new Map(
      placesOf(route)
        .filter((stop) => !elsewhere.has(stop.id))
        .map((stop) => [stop.id, stop.name]),
    )
    const best = ranked.find((poi) => own.has(poi.id))
    return best ? `Via ${own.get(best.id)}` : fallback
  }

  return new Map(alternatives.map((route) => [route.id, nameOf(route)]))
}

/** `routeNames` for a plan, once it and the area's places have loaded. */
export function useRouteNames(alternatives: Alternative[] | undefined): Map<string, string> {
  const { data: pois } = usePois()
  return useMemo(() => routeNames(alternatives ?? [], pois ?? []), [alternatives, pois])
}
