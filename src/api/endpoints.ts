import { client } from './client'
import { unwrap } from './errors'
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

/** One day's alternatives. Solving can take a minute: the backend routes every hop through OTP. */
export function solveItinerary(
  request: ItineraryRequest,
  signal?: AbortSignal,
): Promise<ItineraryResponse> {
  return unwrap(client.POST('/solver/itinerary', { body: request, signal }))
}

/** A trip's alternatives, its days solved together so no place is visited twice. */
export function solveMultiDayItinerary(
  request: MultiDayItineraryRequest,
  signal?: AbortSignal,
): Promise<MultiDayItineraryResponse> {
  return unwrap(client.POST('/solver/itinerary/multi-day', { body: request, signal }))
}
