import type { Poi } from '@/api'
import type { T } from '@/shared/i18n'

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']

/** The weekday of an instant in a timezone, as the backend names it. */
function weekdayIn(iso: string, timezone: string): string {
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(new Date(iso))
  return DAYS[new Date(`${date}T00:00:00Z`).getUTCDay()] as string
}

/**
 * Whether it is open around the clock, every day. The backend also says so of outdoor places it has
 * no hours for, gated parks and cemeteries among them, so it is not to be told as a fact.
 */
function isAlwaysOpen(hours: NonNullable<Poi['opening_hours']>): boolean {
  return DAYS.every((day) => {
    const [window, ...more] = hours[day] ?? []
    return window && more.length === 0 && isAllDay(window)
  })
}

const isAllDay = ({ start, end }: { start: string; end: string }) =>
  start.startsWith('00:00') && end.startsWith('23:59')

/** `'10:00–18:00'` on the day of the instant; null when the hours are not known. */
export function hoursOn(
  poi: Poi,
  iso: string,
  timezone: string,
  t: T,
  closed = t('stop.closed'),
): string | null {
  if (!poi.opening_hours || isAlwaysOpen(poi.opening_hours)) return null
  const windows = poi.opening_hours[weekdayIn(iso, timezone)] ?? []
  if (windows.length === 0) return closed
  return windows
    .map((window) =>
      isAllDay(window) ? t('stop.allDay') : `${window.start.slice(0, 5)}–${window.end.slice(0, 5)}`,
    )
    .join(', ')
}

export function categoryName(category: string, t: T): string {
  return t.opt(`category.${category}`) ?? category.replaceAll('_', ' ')
}

export function categoryNames(poi: Pick<Poi, 'categories'>, t: T): string {
  return poi.categories.map((c) => categoryName(c, t)).join(', ')
}

/** The description in the interface's language, or in the other when it has none. */
export function descriptionOf(poi: Poi, t: T): string | null {
  return t.lang === 'pl'
    ? (poi.description_pl ?? poi.description_en)
    : (poi.description_en ?? poi.description_pl)
}

/** Minutes since midnight and the weekday of an instant, as the city's clocks show them. */
function clockIn(now: Date, timezone: string): number {
  const [hh = 0, mm = 0] = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
    .format(now)
    .split(':')
    .map(Number)
  return hh * 60 + mm
}

const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))

/**
 * "open until 18:00" or "closed now", for a list. Null when the hours are not known, or say open
 * around the clock, which cannot be trusted (`isAlwaysOpen`).
 */
export function openNow(
  poi: Pick<Poi, 'opening_hours'>,
  timezone: string,
  t: T,
  now = new Date(),
): string | null {
  const hours = poi.opening_hours
  if (!hours || isAlwaysOpen(hours)) return null
  const minute = clockIn(now, timezone)
  const window = (hours[weekdayIn(now.toISOString(), timezone)] ?? []).find(
    ({ start, end }) => minutesOf(start) <= minute && minute < minutesOf(end),
  )
  return window ? t('place.openUntil', { time: window.end.slice(0, 5) }) : t('place.closedNow')
}

/** The week from Monday, each day with its hours, and which one is today. Null when not known. */
export function weekHours(
  poi: Pick<Poi, 'opening_hours'>,
  timezone: string,
  t: T,
  now = new Date(),
): { day: string; hours: string; today: boolean }[] | null {
  const hours = poi.opening_hours
  if (!hours || isAlwaysOpen(hours)) return null
  const today = weekdayIn(now.toISOString(), timezone)
  const name = new Intl.DateTimeFormat(t.lang, { weekday: 'long', timeZone: 'UTC' })
  return [1, 2, 3, 4, 5, 6, 0].map((index) => {
    const key = DAYS[index] as string
    const windows = hours[key] ?? []
    return {
      // 4 January 1970 was a Sunday.
      day: name.format(new Date(Date.UTC(1970, 0, 4 + index))),
      hours: windows.length
        ? windows
            .map((w) =>
              isAllDay(w) ? t('stop.allDay') : `${w.start.slice(0, 5)}–${w.end.slice(0, 5)}`,
            )
            .join(', ')
        : t('explore.closed'),
      today: key === today,
    }
  })
}
