import type { PoiSummary } from '@/api'
import type { Route } from '@/features/itinerary'
import type { PlaceRef } from '@/features/places'
import { visitMinutes } from '@/features/places'
import { ROUTE_COUNT } from './request'
import type { Submitted } from './store'

/**
 * The backend has no must-visit or never-visit places yet, so the app picks from the routes it
 * got: those with every place asked for and none to avoid. Move this to the backend's request
 * when it takes them, and delete it.
 */
export function pickRoutes(
  routes: Route[],
  { must, avoid }: { must: PlaceRef[]; avoid: PlaceRef[] },
): Route[] {
  const wanted = must.map((p) => p.id)
  const unwanted = new Set(avoid.map((p) => p.id))
  return routes
    .filter((route) => {
      const ids = new Set(route.stops.map((s) => s.id))
      return wanted.every((id) => ids.has(id)) && !route.stops.some((s) => unwanted.has(s.id))
    })
    .slice(0, ROUTE_COUNT)
}

/** The routes to show: the backend's own choice when it was told the places, the app's otherwise. */
export function routesFor(routes: Route[], submitted: Submitted): Route[] {
  return submitted.request.preferences
    ? routes.slice(0, ROUTE_COUNT)
    : pickRoutes(routes, submitted)
}

/** Why no route is left, in the order the traveller can fix it. */
export type Problem =
  | { kind: 'must'; hoursNeeded: number; count: number }
  | { kind: 'avoid' }
  | { kind: 'none' }

/** Hours the places asked for take to visit, rounded up, without the walks between them. */
export function visitHours(must: PlaceRef[], pois: PoiSummary[]): number {
  const byId = new Map(pois.map((p) => [p.id, p]))
  const minutes = must.reduce((sum, p) => {
    const poi = byId.get(p.id)
    return sum + (poi ? visitMinutes(poi) : 45)
  }, 0)
  return Math.max(1, Math.ceil(minutes / 60))
}

export function whyNoRoute(
  routes: Route[],
  { must, avoid }: { must: PlaceRef[]; avoid: PlaceRef[] },
  pois: PoiSummary[],
): Problem {
  const wanted = must.map((p) => p.id)
  const withMust = routes.filter((r) => wanted.every((id) => r.stops.some((s) => s.id === id)))
  if (must.length > 0 && withMust.length === 0) {
    return { kind: 'must', hoursNeeded: visitHours(must, pois), count: must.length }
  }
  const unwanted = new Set(avoid.map((p) => p.id))
  const allPassOne =
    routes.length > 0 && routes.every((r) => r.stops.some((s) => unwanted.has(s.id)))
  return allPassOne ? { kind: 'avoid' } : { kind: 'none' }
}
