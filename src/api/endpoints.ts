import { client } from './client'
import { ApiError, unwrap } from './errors'
import { getTurnstileToken } from './turnstile'
import type {
  CityAreaInfo,
  CityInfo,
  ItineraryRequest,
  MultiDaySolutionResponse,
  Poi,
  PoiSummary,
  SolutionResponse,
  TimetableInfo,
} from './types'

/** One function per backend operation. Features call these, never `client` directly. */

/** The cities the backend serves, with how many places each has. */
export function getCities(signal?: AbortSignal): Promise<CityInfo[]> {
  return unwrap(client.GET('/cities', { signal }))
}

/** Every place in a city, in brief. */
export function getCityPois(city: string, signal?: AbortSignal): Promise<PoiSummary[]> {
  return unwrap(client.GET('/cities/{city}/pois', { params: { path: { city } }, signal }))
}

/** Everything known about one place. */
export function getPoi(id: string, signal?: AbortSignal): Promise<Poi> {
  return unwrap(client.GET('/pois/{poi_id}', { params: { path: { poi_id: id } }, signal }))
}

/** Where a trip in a city may start and end: its boundary, and how far outside it still counts. */
export function getCityArea(city: string, signal?: AbortSignal): Promise<CityAreaInfo> {
  return unwrap(client.GET('/cities/{city}/area', { params: { path: { city } }, signal }))
}

/**
 * When a city's timetables were last updated. Asking wakes the city's routing server if it is
 * idle, so the first answer after a quiet spell can take a while.
 */
export function getTimetableInfo(city: string, signal?: AbortSignal): Promise<TimetableInfo> {
  return unwrap(client.GET('/cities/{city}/timetables', { params: { path: { city } }, signal }))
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

/** A solve cut off after this long was given up on; before it, the server could not be reached. */
const GAVE_UP_AFTER_MS = 50_000

/**
 * A proxy that gives up on a slow solve answers without CORS headers, and a browser that does gives
 * no answer at all. Both look like no connection (status 0), and "check your connection" would be
 * wrong advice: how long it took, with the device online, tells them apart.
 */
export function asTimeout(error: unknown, elapsedMs: number, online = navigator.onLine): unknown {
  const cutOff = error instanceof ApiError && error.status === 0
  if (!cutOff || !online || elapsedMs < GAVE_UP_AFTER_MS) return error
  return new ApiError({ status: 504, title: 'The server is not responding', cause: error })
}

/**
 * One day's alternatives, best first. Solving can take a minute: the backend routes every hop
 * through OpenTripPlanner.
 */
export async function solveItinerary(
  request: ItineraryRequest,
  signal?: AbortSignal,
): Promise<SolutionResponse[]> {
  const headers = await turnstileHeaders(signal)
  const startedAt = Date.now()
  const solutions: (SolutionResponse | MultiDaySolutionResponse)[] = await unwrap(
    client.POST('/solver/itinerary', { body: request, headers, signal }),
  ).catch((error: unknown) => {
    throw asTimeout(error, Date.now() - startedAt)
  })
  return solutions.filter(isOneDay)
}
