import type { components } from './schema.gen'

/** Short names for the generated schemas. Add one here when a feature needs it. */
type Schemas = components['schemas']

export type City = Schemas['CityResponse']
export type PoiCategory = Schemas['PoiCategory']
export type Poi = Schemas['PoiResponse']
export type ItineraryRequest = Schemas['ItineraryRequest']
export type SolutionResponse = Schemas['ItinerarySolutionResponse']
export type MultiDaySolutionResponse = Schemas['MultiDaySolutionResponse']
export type DaySolutionResponse = Schemas['DaySolutionResponse']
export type LegResponse = Schemas['LegSchema']
export type ScheduledStopResponse = Schemas['ScheduledStopSchema']
export type TimetableNotice = Schemas['TimetableNoticeSchema']
