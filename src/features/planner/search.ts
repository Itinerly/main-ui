import { z } from 'zod'
import type { Area, PoiCategory } from '@/api'
import { CATEGORY_ORDER } from '@/features/pois'
import { todayIn } from '@/shared/lib/time'

const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM')

const category = z.enum(CATEGORY_ORDER as [PoiCategory, ...PoiCategory[]])
const LEVELS = ['love', 'hate', 'never'] as const
export type InterestLevel = (typeof LEVELS)[number]

/**
 * How the traveller feels about each kind of place. A kind left out is neutral. `hate` only
 * makes its places count for less; `never` leaves them all out.
 */
const interestLevels = z.partialRecord(category, z.enum(LEVELS))
export type Interests = z.infer<typeof interestLevels>

/**
 * Interests as a link may carry them. Older links listed the loved kinds as an array; those
 * still open, as loved. Unknown kinds and levels are dropped rather than breaking the link.
 */
function interestsFromUrl(value: unknown): Interests {
  const entries: [unknown, unknown][] = Array.isArray(value)
    ? value.map((c) => [c, 'love'])
    : value && typeof value === 'object'
      ? Object.entries(value)
      : []
  const interests: Interests = {}
  for (const [key, level] of entries) {
    const known = category.safeParse(key)
    if (known.success && LEVELS.includes(level as InterestLevel)) {
      interests[known.data] = level as InterestLevel
    }
  }
  return interests
}

const PICKS = ['must', 'never'] as const
export type PlacePick = (typeof PICKS)[number]

/** Places picked by hand, by id. One pick per place, so none can be both. */
const placePicks = z.record(z.string(), z.enum(PICKS))
export type PlacePicks = z.infer<typeof placePicks>

/** The backend's limits on the traveller's own words (`PreferencesSchema.searches`). */
export const MAX_SEARCHES = 5
export const SEARCH_LENGTH = { min: 2, max: 80 } as const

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

/** Searches as a link may carry them: the ones that cannot be sent are dropped. */
function searchesFromUrl(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.reduce<string[]>((searches, text) => {
    const added = addSearch(searches, String(text))
    return added.error === undefined ? added.searches : searches
  }, [])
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

/** The city of plan links from before links said which: there was only this one. */
const FIRST_AREA = 'poznan'

const fields = {
  /** The city, by its slug. */
  area: z.string(),
  /** The first day; the others follow it. */
  date: z.iso.date('Pick a date'),
  days: z.array(daySchema).min(1).max(MAX_DAYS),
  interests: interestLevels,
  places: placePicks,
  searches: z.array(z.string()).max(MAX_SEARCHES),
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
}

/** The form's settings, exactly as the form holds them. */
export const planFormSchema = z.object(fields)

/** Links from before trips could have several days kept their one day's settings at the top. */
function daysFromUrl(value: unknown): unknown {
  if (!value || typeof value !== 'object' || 'days' in value) return value
  const { lat, lon, from, to, travelLimitMinutes, ...trip } = value as Record<string, unknown>
  return { ...trip, days: [{ lat, lon, from, to, travelLimitMinutes }] }
}

/**
 * Everything a plan request needs, in URL-friendly form. This is what lives in the address
 * bar on /plan/results, so a link or a refresh brings back the same plan.
 */
export const planSearchSchema = z.preprocess(
  daysFromUrl,
  z.object({
    ...fields,
    interests: z.preprocess(interestsFromUrl, interestLevels),
    // Links from before these settings existed do not have them.
    area: fields.area.default(FIRST_AREA),
    places: placePicks.default({}),
    searches: z.preprocess(searchesFromUrl, fields.searches),
    wheelchair: z.boolean().default(false),
    preferFree: z.boolean().default(false),
    preferVariety: z.boolean().default(false),
  }),
)

export type PlanSearch = z.infer<typeof planFormSchema>

export type PreferenceSettings = Pick<
  PlanSearch,
  'transit' | 'interests' | 'places' | 'searches' | 'wheelchair' | 'preferFree' | 'preferVariety'
>

export const NO_PREFERENCES: PreferenceSettings = {
  transit: true,
  interests: {},
  places: {},
  searches: [],
  wheelchair: false,
  preferFree: false,
  preferVariety: false,
}

/** A day out from the area centre, today, 10:00 to 18:00. */
export function defaultSearch(area: Area, now = new Date()): PlanSearch {
  return {
    area: area.slug,
    date: todayIn(area.timezone, now),
    days: [{ lat: area.center.lat, lon: area.center.lon, from: '10:00', to: '18:00' }],
    ...NO_PREFERENCES,
    count: 3,
    method: 'heuristic',
    maxPois: 25,
  }
}

const FIELD_NAMES = Object.keys(fields) as (keyof PlanSearch)[]

/**
 * Only the plan's own settings, without what the pages add to the same address (the open
 * day and place). The plan's cache key, so opening either never solves it again.
 */
export function planSettings(search: PlanSearch): PlanSearch {
  const settings: Partial<Record<keyof PlanSearch, unknown>> = {}
  for (const name of FIELD_NAMES) {
    if (search[name] !== undefined) settings[name] = search[name]
  }
  return settings as PlanSearch
}
