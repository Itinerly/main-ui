import { type City, pointName } from '@/features/city'
import type { T } from '@/shared/i18n'
import { addDays, formatClock, todayIn } from '@/shared/lib/time'
import type { Submitted } from './store'

/** One line on what routes were made for: the day, the hours, how, and from where. */
export function tripLine(submitted: Submitted, city: City, t: T): string {
  const { transit } = submitted.request
  // The app always sends both; the contract lets a caller leave them out.
  const start_time = submitted.request.start_time ?? ''
  const end_time = submitted.request.end_time ?? ''
  const date = start_time.slice(0, 10)
  const today = todayIn(city.timezone)
  const day =
    date === today
      ? t('prefs.today')
      : date === addDays(today, 1)
        ? t('prefs.tomorrow')
        : new Intl.DateTimeFormat(t.lang, {
            day: 'numeric',
            month: 'short',
            timeZone: 'UTC',
          }).format(new Date(`${date}T00:00:00Z`))
  return [
    day,
    `${formatClock(start_time, city.timezone)}–${formatClock(end_time, city.timezone)}`,
    transit ? t('prefs.transit') : t('prefs.walking'),
    t('trip.from', { name: pointName(submitted.startName, t.lang) }),
  ].join(' · ')
}
