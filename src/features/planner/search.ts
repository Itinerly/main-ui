import { z } from 'zod'
import type { City, PoiCategory } from '@/api'
import { CATEGORY_ORDER } from '@/features/pois'
import { todayIn } from '@/shared/lib/time'

const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:MM')

/**
 * Everything a plan request needs, in URL-friendly form. This is what lives in the address
 * bar on /plan/results, so a link or a refresh brings back the same plan.
 */
export const planSearchSchema = z
  .object({
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
    date: z.iso.date('Pick a date'),
    from: clock,
    to: clock,
    interests: z.array(z.enum(CATEGORY_ORDER as [PoiCategory, ...PoiCategory[]])),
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
  })
  .refine((s) => s.to > s.from, { message: 'The day has to end after it starts', path: ['to'] })

export type PlanSearch = z.infer<typeof planSearchSchema>

/** A day out from the city centre, today, 10:00 to 18:00. */
export function defaultSearch(city: City, now = new Date()): PlanSearch {
  return {
    lat: city.center.lat,
    lon: city.center.lon,
    date: todayIn(city.timezone, now),
    from: '10:00',
    to: '18:00',
    interests: [],
    transit: true,
    count: 3,
    method: 'heuristic',
    maxPois: 25,
  }
}
