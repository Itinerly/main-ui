import type { Poi } from '@/api'
import type { T } from '@/shared/i18n'

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']

/** The weekday of an instant in a timezone, as the backend names it. */
function weekdayIn(iso: string, timezone: string): string {
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(new Date(iso))
  return DAYS[new Date(`${date}T00:00:00Z`).getUTCDay()] as string
}

/** `'10:00–18:00'` on the day of the instant; null when the backend knows no hours for the place. */
export function hoursOn(
  poi: Poi,
  iso: string,
  timezone: string,
  t: T,
  closed = t('stop.closed'),
): string | null {
  if (!poi.opening_hours) return null
  const windows = poi.opening_hours[weekdayIn(iso, timezone)] ?? []
  if (windows.length === 0) return closed
  return windows
    .map(({ start, end }) =>
      start.startsWith('00:00') && end.startsWith('23:59')
        ? t('stop.allDay')
        : `${start.slice(0, 5)}–${end.slice(0, 5)}`,
    )
    .join(', ')
}

export function categoryName(category: string, t: T): string {
  return t.opt(`category.${category}`) ?? category.replaceAll('_', ' ')
}

export function categoryNames(poi: Poi, t: T): string {
  return poi.categories.map((c) => categoryName(c, t)).join(', ')
}

/** The description in the interface's language, or in the other when it has none. */
export function descriptionOf(poi: Poi, t: T): string | null {
  return t.lang === 'pl'
    ? (poi.description_pl ?? poi.description_en)
    : (poi.description_en ?? poi.description_pl)
}
