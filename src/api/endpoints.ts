import { client } from './client'
import { unwrap } from './errors'
import { getTurnstileToken } from './turnstile'
import type {
  ItineraryRequest,
  ItineraryResponse,
  MultiDayItineraryRequest,
  MultiDayItineraryResponse,
} from './types'

/** One function per backend operation. Features call these, never `client` directly. */

export function getAreas() {
  return unwrap(client.GET('/areas'))
}

/** Every place inside the area's boundary, the same one the solver plans in. */
export function getAreaPois(area: string) {
  return unwrap(client.GET('/pois', { params: { query: { area } } }))
}

/** The solver is the one thing the backend only does for a visitor Turnstile has checked. */
async function turnstileHeaders(signal?: AbortSignal) {
  const token = await getTurnstileToken(signal)
  return token ? { 'X-Turnstile-Token': token } : undefined
}

/** One day's alternatives. Solving can take a minute: the backend routes every hop through OTP. */
export async function solveItinerary(
  request: ItineraryRequest,
  signal?: AbortSignal,
): Promise<ItineraryResponse> {
  const headers = await turnstileHeaders(signal)
  return unwrap(client.POST('/solver/itinerary', { body: request, headers, signal }))
}

/** A trip's alternatives, its days solved together so no place is visited twice. */
export async function solveMultiDayItinerary(
  request: MultiDayItineraryRequest,
  signal?: AbortSignal,
): Promise<MultiDayItineraryResponse> {
  const headers = await turnstileHeaders(signal)
  return unwrap(client.POST('/solver/itinerary/multi-day', { body: request, headers, signal }))
}
