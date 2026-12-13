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

export type Area = Schemas['AreaResponse']
export type PoiCategory = Schemas['PoiCategory']
export type Poi = Schemas['PoiResponse']

export type PreferenceStrength = Schemas['PreferenceStrength']
/**
 * What the traveller likes. openapi-typescript drops `propertyNames`, so the generated
 * `categories` takes any string; narrowed here so a misspelt category does not compile.
 */
export type Preferences = Omit<Schemas['PreferencesSchema'], 'categories'> & {
  categories?: CategoryRatings
}
export type CategoryRatings = Partial<Record<PoiCategory, PreferenceStrength>>
export type ItineraryRequest = Omit<Schemas['ItineraryRequest'], 'preferences'> & {
  preferences?: Preferences
}

export type MultiDayItineraryRequest = Omit<Schemas['MultiDayItineraryRequest'], 'preferences'> & {
  preferences?: Preferences
}

export type ItineraryResponse = Received<Schemas['ItineraryResponse']>
export type MultiDayItineraryResponse = Received<Schemas['MultiDayItineraryResponse']>
export type SolutionResponse = Received<Schemas['ItinerarySolutionResponse']>
export type MultiDaySolutionResponse = Received<Schemas['MultiDaySolutionResponse']>
export type DaySolutionResponse = Received<Schemas['DaySolutionResponse']>
export type LegResponse = Received<Schemas['LegSchema']>
export type ScheduledStopResponse = Schemas['ScheduledStopSchema']
/** How one of the traveller's own searches was read, and whether any place matched it. */
export type SearchOutcome = Schemas['SearchOutcomeSchema']
export type TimetableNotice = Schemas['TimetableNoticeSchema']

/** Every error the backend describes: its own problems, and FastAPI's request validation. */
export type Problem = Schemas['ProblemResponse']
export type ValidationProblem = Schemas['HTTPValidationError']
