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

export type TimetableInfo = Schemas['TimetableInfo']
export type CityAreaInfo = Schemas['CityAreaInfo']
export type PoiCategory = Schemas['PoiCategory']
export type Poi = Schemas['PoiResponse']
/** A place as the city's list has it; `Poi` is everything, asked for one place at a time. */
export type PoiSummary = Schemas['PoiSummaryResponse']
export type CityInfo = Schemas['CityResponse']

/**
 * What the traveller likes, as the backend's personalization takes it. Written by hand: it is in no
 * released contract yet (main-platform's ITIN-65 and ITIN-67 branches), and a backend without it
 * refuses the whole request. Sent only with `VITE_PERSONALIZATION`; once the contract has it, take
 * it from there.
 */
export interface Preferences {
  categories: Partial<Record<PoiCategory, 'hate' | 'neutral' | 'love'>>
  /** Visited before any other place; those that do not fit are left out of the route. */
  must_visit: string[]
  /** Never visited. */
  forbidden: string[]
}
export type ItineraryRequest = Schemas['ItineraryRequest'] & { preferences?: Preferences }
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
