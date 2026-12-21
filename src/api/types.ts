import type { components } from './schema.gen'

/** Short names for the generated schemas. Add one here when a feature needs it. */
type Schemas = components['schemas']

/**
 * A response as openapi-fetch hands it over. Its `Readable` maps every array to a plain
 * array, so tuples are widened: the backend's `[lat, lon]` pairs arrive as `number[]`.
 * Only needed for responses that hold tuples.
 */
type Received<T> = T extends readonly (infer Item)[]
  ? Received<Item>[]
  : T extends object
    ? { [K in keyof T]: Received<T[K]> }
    : T

export type PoiCategory = Schemas['PoiCategory']
export type Poi = Schemas['PoiResponse']
export type ItineraryRequest = Schemas['ItineraryRequest']
export type SolutionResponse = Received<Schemas['ItinerarySolutionResponse']>
export type MultiDaySolutionResponse = Received<Schemas['MultiDaySolutionResponse']>
export type LegResponse = Received<Schemas['LegSchema']>
export type ScheduledStopResponse = Schemas['ScheduledStopSchema']
export type TimetableNotice = Schemas['TimetableNoticeSchema']
export type ValidationProblem = Schemas['HTTPValidationError']

/**
 * The backend's own errors (problem+json). The contract only lists them by status, with no body,
 * so their shape is written down here.
 */
export interface Problem {
  type?: string
  title: string
  status: number
  detail?: string
}
