import { z } from 'zod'
import type { Area, PoiCategory } from '@/api'
import { CATEGORY_ORDER } from '@/features/pois'
import { todayIn } from '@/shared/lib/time'

const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM')

const category = z.enum(CATEGORY_ORDER as [PoiCategory, ...PoiCategory[]])
const interestLevel = z.enum(['love', 'hate', 'never'])
export type InterestLevel = z.infer<typeof interestLevel>

/**
 * How the traveller feels about each kind of place. A kind left out is neutral. `hate` only
 * makes its places count for less; `never` leaves them all out.
 */
const interestLevels = z.partialRecord(category, interestLevel)
export type Interests = z.infer<typeof interestLevels>

const placePick = z.enum(['must', 'never'])
export type PlacePick = z.infer<typeof placePick>

/** Places picked by hand, by id. One pick per place, so none can be both. */
const placePicks = z.record(z.string(), placePick)
export type PlacePicks = z.infer<typeof placePicks>

/** The backend's limits on the traveller's own words (`PreferencesSchema.searches`). */
const MAX_SEARCHES = 5
const SEARCH_LENGTH = { min: 2, max: 80 } as const

/**
 * The list with one more search, or why it cannot be added. Compared the way the backend does
 * (spaces collapsed, any case), because it refuses a list that says the same thing twice.
 */
export function addSearch(
  searches: string[],
  typed: string,
): { searches: string[]; error?: undefined } | { error: string } {
  const text = typed.trim().replace(/\s+/g, ' ')
  if (text.length < SEARCH_LENGTH.min) return { error: 'Use at least 2 characters' }
  if (text.length > SEARCH_LENGTH.max) return { error: 'Use at most 80 characters' }
  if (searches.some((s) => s.toLowerCase() === text.toLowerCase())) {
    return { error: 'You have already added this' }
  }
  if (searches.length >= MAX_SEARCHES) return { error: 'Remove one first: 5 is the most' }
  return { searches: [...searches, text] }
}

/** The most days the backend plans at once (`MultiDayItineraryRequest.days`). */
export const MAX_DAYS = 5

const position = {
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
}

/** What each day of the trip has of its own. The rest of the settings are the whole trip's. */
const daySchema = z
  .object({
    /** Where the day starts. */
    ...position,
    /** Where it ends. Left out, it ends where it starts. */
    end: z.object(position).optional(),
    from: clock,
    to: clock,
    travelLimitMinutes: z
      .number('Enter minutes, or leave it empty')
      .positive('Use more than 0 minutes, or leave it empty')
      .optional(),
  })
  .refine((day) => day.to > day.from, {
    message: 'The day has to end after it starts',
    path: ['to'],
  })
export type DaySettings = z.infer<typeof daySchema>

/**
 * Everything a plan request needs, in URL-friendly form: what the form holds, and what lives in the
 * address bar on /plan/results, so a link or a refresh brings back the same plan.
 */
export const planSearchSchema = z.object({
  /** The city, by its slug. */
  area: z.string(),
  /** The first day; the others follow it. */
  date: z.iso.date('Pick a date'),
  days: z.array(daySchema).min(1).max(MAX_DAYS),
  interests: interestLevels,
  places: placePicks,
  searches: z.array(z.string().min(SEARCH_LENGTH.min).max(SEARCH_LENGTH.max)).max(MAX_SEARCHES),
  wheelchair: z.boolean(),
  preferFree: z.boolean(),
  preferVariety: z.boolean(),
  transit: z.boolean(),
  count: z.number().int().min(1).max(6),
  method: z.enum(['heuristic', 'milp', 'auto']),
  maxPois: z
    .number('Enter how many places to consider')
    .int('Use a whole number of places')
    .min(1, 'Consider at least 1 place')
    .max(60, 'Consider at most 60 places'),
})
export type PlanSearch = z.infer<typeof planSearchSchema>

/** The address of a plan's results: the plan's settings, and what is open of it. */
export const resultsSearchSchema = planSearchSchema.extend({
  /** The day to show, from 0. Without it, the whole trip, or the first day of an open route. */
  day: z.number().int().min(0).optional(),
  /** The place on the open route whose card is showing. */
  poi: z.string().optional(),
})
export type ResultsSearch = z.infer<typeof resultsSearchSchema>

/** Only the plan's own settings. They are its cache key, so opening a day or a place keeps it. */
export function planSettings({ day: _day, poi: _poi, ...settings }: ResultsSearch): PlanSearch {
  return settings
}

/** Whether two settings, or parts of them, are the same. */
export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** A day out from the area centre, today, 10:00 to 18:00. */
export function defaultSearch(area: Area, now = new Date()): PlanSearch {
  return {
    area: area.slug,
    date: todayIn(area.timezone, now),
    days: [{ lat: area.center.lat, lon: area.center.lon, from: '10:00', to: '18:00' }],
    transit: true,
    interests: {},
    places: {},
    searches: [],
    wheelchair: false,
    preferFree: false,
    preferVariety: false,
    count: 3,
    method: 'heuristic',
    maxPois: 25,
  }
}
