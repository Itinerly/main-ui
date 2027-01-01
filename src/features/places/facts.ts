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
