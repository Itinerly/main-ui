import type { PoiSummary } from '@/api'
import { placeName } from '@/features/places'
import type { Lang, T } from '@/shared/i18n'
import type { Route } from './model'

/** How much less walking earns a route its name; below this the difference does not matter. */
const MIN_WALKING_SAVED_MINUTES = 5

/** `'A'` for the first route in the list, `'B'` for the next. */
export function routeLetter(index: number): string {
  return String.fromCharCode(65 + index)
}

/**
 * The route with its stops named in the interface's language. The solver names them in English
 * only; the city's places have both. A stop that is not among them keeps the solver's name.
 */
export function nameStops(route: Route, pois: PoiSummary[], lang: Lang): Route {
  const byId = new Map(pois.map((p) => [p.id, p]))
  return {
    ...route,
    stops: route.stops.map((stop) => {
      const poi = byId.get(stop.id)
      return poi ? { ...stop, name: placeName(poi, lang) } : stop
    }),
  }
}

const GREEN = new Set(['park_garden', 'nature'])

/**
 * A name for each route: the first thing that is true of it and of no other. The solver gives
 * routes no theme of their own, so this only says what came out. `pois` tell which stops are
 * green; without them that name is never given.
 */
export function routeNames(routes: Route[], pois: PoiSummary[], t: T): string[] {
  const green = new Set(pois.filter((p) => p.categories.some((c) => GREEN.has(c))).map((p) => p.id))
  const greens = (route: Route) => route.stops.filter((s) => green.has(s.id)).length

  return routes.map((route, index) => {
    const others = routes.filter((other) => other !== route)
    const fallback = t('name.route', { letter: routeLetter(index) })
    if (others.length === 0) return fallback

    if (others.every((o) => route.stops.length > o.stops.length)) return t('name.mostSights')
    if (
      others.every(
        (o) => o.totals.walkingMinutes - route.totals.walkingMinutes >= MIN_WALKING_SAVED_MINUTES,
      )
    ) {
      return t('name.leastWalking')
    }
    if (greens(route) > 0 && others.every((o) => greens(route) > greens(o))) return t('name.green')
    return fallback
  })
}
