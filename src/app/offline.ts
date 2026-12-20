import { useEffect } from 'react'
import { getAreaPois, getAreas } from '@/api'
import { useArea } from '@/features/area'
import { type Plan, planCoordinates } from '@/features/itinerary'
import { saveMap } from '@/features/map'

/** Resolves once the service worker sees this page's requests. Never where there is none. */
function workerInCharge(signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const worker = navigator.serviceWorker
    if (worker?.controller) resolve()
    else worker?.addEventListener('controllerchange', () => resolve(), { once: true, signal })
  })
}

/**
 * Makes sure that the open route can be followed without a connection. The plan is saved already
 * (`useLastRouteStore`); this has the service worker keep what is drawn around it: the cities, the
 * places for their cards, and the map along the whole route. A first visit loads all that before
 * there is a service worker, so it is asked for again here.
 */
export function useKeepOffline(plan: Plan | undefined, routeId: string) {
  const { slug, bounds } = useArea()
  useEffect(() => {
    if (!plan) return
    const left = new AbortController()
    const keep = async () => {
      await workerInCharge(left.signal)
      // Ask the browser not to clear it when space runs low. Only the installed app asks, because
      // Firefox puts the question to the user.
      if (matchMedia('(display-mode: standalone)').matches) void navigator.storage.persist()
      await Promise.all([
        getAreas(),
        getAreaPois(slug),
        saveMap(bounds, planCoordinates(plan, routeId, null), left.signal),
      ])
    }
    // Without a connection, what was kept before has to do.
    keep().catch(() => undefined)
    return () => left.abort()
  }, [plan, routeId, slug, bounds])
}
