import { client } from './client'
import { unwrap } from './errors'
import type { ItineraryRequest, MultiDaySolutionResponse, SolutionResponse } from './types'

/** One function per backend operation. Features call these, never `client` directly. */

export function getCities() {
  return unwrap(client.GET('/cities'))
}

export function getNearbyPois(params: { lat: number; lon: number; radiusMeters: number }) {
  return unwrap(
    client.GET('/pois/nearby', {
      params: { query: { lat: params.lat, lon: params.lon, radius_m: params.radiusMeters } },
    }),
  )
}

/** Solving can take a minute: the backend routes every hop through OTP. */
export function solveItinerary(
  request: ItineraryRequest,
  signal?: AbortSignal,
): Promise<SolutionResponse[] | MultiDaySolutionResponse[]> {
  // openapi-fetch widens the [lat, lon] geometry tuples to number[]; the schema type keeps them.
  return unwrap(client.POST('/solver/itinerary', { body: request, signal })) as Promise<
    SolutionResponse[] | MultiDaySolutionResponse[]
  >
}
