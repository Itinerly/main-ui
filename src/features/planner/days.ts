import { addDays } from '@/shared/lib/time'
import type { DaySettings, PlanSearch } from './search'

/**
 * A trip's days, and editing them together or one by one. Everywhere in the app a `day` is the
 * day's index in the trip, or null for all of them.
 */

/** The two places of a day that are picked on the map. */
export type DayPoint = 'start' | 'end'

/** What can differ between days. A point is one setting, though it is two numbers. */
export type DayField = 'from' | 'to' | DayPoint | 'travelLimitMinutes'

/** Where a day starts or ends. Null for an end that is not set: it is wherever the start is. */
export function pointOf(
  settings: DaySettings,
  point: DayPoint,
): { lat: number; lon: number } | null {
  return point === 'start' ? settings : (settings.end ?? null)
}

/** The change that puts a day's start or end somewhere else. */
export function movePoint(
  point: DayPoint,
  { lat, lon }: { lat: number; lon: number },
): Partial<DaySettings> {
  return point === 'start' ? { lat, lon } : { end: { lat, lon } }
}

/** The date of each day, in order: the trip runs on from its first date. */
export function tripDates({ date, days }: Pick<PlanSearch, 'date' | 'days'>): string[] {
  return days.map((_, i) => addDays(date, i))
}

/** `day` if the trip has it and has others to tell it from; null (all days) otherwise. */
export function dayOfTrip(day: number | null | undefined, dayCount: number): number | null {
  return day != null && dayCount > 1 && day < dayCount ? day : null
}

function valueKey(settings: DaySettings, field: DayField): string {
  if (field !== 'start' && field !== 'end') return String(settings[field] ?? '')
  const position = pointOf(settings, field)
  return position ? `${position.lat},${position.lon}` : ''
}

/** Whether `field` is not the same on every day. */
export function differs(days: DaySettings[], field: DayField): boolean {
  return days.some((d) => valueKey(d, field) !== valueKey(days[0] as DaySettings, field))
}

/** The days in groups that share a value of `field`, in the order the values first appear. */
export function groupDays(
  days: DaySettings[],
  field: DayField,
): { settings: DaySettings; days: number[] }[] {
  const groups = new Map<string, { settings: DaySettings; days: number[] }>()
  days.forEach((settings, i) => {
    const key = valueKey(settings, field)
    const group = groups.get(key)
    if (group) group.days.push(i)
    else groups.set(key, { settings, days: [i] })
  })
  return [...groups.values()]
}

/** Change one day, or every day (null), whatever each had before. */
export function editDays(
  days: DaySettings[],
  day: number | null,
  patch: Partial<DaySettings>,
): DaySettings[] {
  return days.map((settings, i) =>
    day === null || i === day ? { ...settings, ...patch } : settings,
  )
}

/** Make the trip `count` days long. New days start out like the last one. */
export function resizeDays(days: DaySettings[], count: number): DaySettings[] {
  const last = days.at(-1)
  if (!last) return days
  return Array.from({ length: count }, (_, i) => days[i] ?? { ...last })
}

const toMinutes = (clock: string) => {
  const [hours = 0, minutes = 0] = clock.split(':').map(Number)
  return hours * 60 + minutes
}

/** How many hours the day has, from its start to its end. */
export function hoursLong({ from, to }: DaySettings): number {
  return (toMinutes(to) - toMinutes(from)) / 60
}

/**
 * Every day's end moved by `minutes`, or null when that would take one past midnight, or to its
 * start or before.
 */
export function moveEnds(days: DaySettings[], minutes: number): DaySettings[] | null {
  const moved = days.map((day) => ({ day, end: toMinutes(day.to) + minutes }))
  if (moved.some(({ day, end }) => end >= 24 * 60 || end <= toMinutes(day.from))) return null
  return moved.map(({ day, end }) => {
    const [hh, mm] = [Math.floor(end / 60), end % 60].map((n) => String(n).padStart(2, '0'))
    return { ...day, to: `${hh}:${mm}` }
  })
}
