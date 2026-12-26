import { client } from './client'
import { unwrap } from './errors'
import { getTurnstileToken } from './turnstile'
import type { ItineraryRequest, MultiDaySolutionResponse, Poi, SolutionResponse } from './types'

/** One function per backend operation. Features call these, never `client` directly. */

/** Every place within `radiusMeters` of a point. */
export function getNearbyPois(
  centre: { lat: number; lon: number },
  radiusMeters: number,
  signal?: AbortSignal,
): Promise<Poi[]> {
  return unwrap(
    client.GET('/pois/nearby', {
      params: { query: { lat: centre.lat, lon: centre.lon, radius_m: radiusMeters } },
      signal,
    }),
  )
}

/** The solver is the one thing the backend only does for a visitor Turnstile has checked. */
async function turnstileHeaders(signal?: AbortSignal) {
  const token = await getTurnstileToken(signal)
  return token ? { 'X-Turnstile-Token': token } : undefined
}

/** The endpoint answers a multi-day request with another shape; this app never sends one. */
const isOneDay = (
  solution: SolutionResponse | MultiDaySolutionResponse,
): solution is SolutionResponse => 'schedule' in solution

/**
 * One day's alternatives, best first. Solving can take a minute: the backend routes every hop
 * through OpenTripPlanner.
 */
export async function solveItinerary(
  request: ItineraryRequest,
  signal?: AbortSignal,
): Promise<SolutionResponse[]> {
  const headers = await turnstileHeaders(signal)
  const solutions: (SolutionResponse | MultiDaySolutionResponse)[] = await unwrap(
    client.POST('/solver/itinerary', { body: request, headers, signal }),
  )
  return solutions.filter(isOneDay)
}
