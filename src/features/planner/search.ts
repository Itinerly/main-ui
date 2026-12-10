import { z } from 'zod'
import type { Area, PoiCategory } from '@/api'
import { CATEGORY_ORDER } from '@/features/pois'
import { todayIn } from '@/shared/lib/time'

const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM')

const category = z.enum(CATEGORY_ORDER as [PoiCategory, ...PoiCategory[]])
const LEVELS = ['love', 'hate'] as const
export type InterestLevel = (typeof LEVELS)[number]

/** How the traveller feels about each kind of place. A kind left out is neutral. */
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

const fields = {
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  date: z.iso.date('Pick a date'),
  from: clock,
  to: clock,
  interests: interestLevels,
  transit: z.boolean(),
  count: z.number().int().min(1).max(6),
  method: z.enum(['heuristic', 'milp', 'auto']),
  maxPois: z
    .number('Enter how many places to consider')
    .int('Use a whole number of places')
    .min(1, 'Consider at least 1 place')
    .max(60, 'Consider at most 60 places'),
  travelLimitMinutes: z
    .number('Enter minutes, or leave it empty')
    .positive('Use more than 0 minutes, or leave it empty')
    .optional(),
}

type Fields = z.output<z.ZodObject<typeof fields>>
const endsAfterStart = (s: Fields) => s.to > s.from
const endsAfterStartError = { message: 'The day has to end after it starts', path: ['to'] }

/** The form's settings, exactly as the form holds them. */
export const planFormSchema = z.object(fields).refine(endsAfterStart, endsAfterStartError)

/**
 * Everything a plan request needs, in URL-friendly form. This is what lives in the address
 * bar on /plan/results, so a link or a refresh brings back the same plan.
 */
export const planSearchSchema = z
  .object({ ...fields, interests: z.preprocess(interestsFromUrl, interestLevels) })
  .refine(endsAfterStart, endsAfterStartError)

export type PlanSearch = z.infer<typeof planFormSchema>

/** A day out from the area centre, today, 10:00 to 18:00. */
export function defaultSearch(area: Area, now = new Date()): PlanSearch {
  return {
    lat: area.center.lat,
    lon: area.center.lon,
    date: todayIn(area.timezone, now),
    from: '10:00',
    to: '18:00',
    interests: {},
    transit: true,
    count: 3,
    method: 'heuristic',
    maxPois: 25,
  }
}

const FIELD_NAMES = Object.keys(fields) as (keyof PlanSearch)[]

/**
 * Only the plan's own settings, without what the pages add to the same address (the list's
 * sort, the open route's day and place). The plan's cache key, so sorting or opening a place
 * never solves it again.
 */
export function planSettings(search: PlanSearch): PlanSearch {
  const settings: Partial<Record<keyof PlanSearch, unknown>> = {}
  for (const name of FIELD_NAMES) {
    if (search[name] !== undefined) settings[name] = search[name]
  }
  return settings as PlanSearch
}
