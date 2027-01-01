import { Link } from '@tanstack/react-router'
import { type City, pointName } from '@/features/city'
import { useT } from '@/shared/i18n'
import { addDays, formatClock, todayIn } from '@/shared/lib/time'
import { Icon } from '@/shared/ui/icon'
import type { Submitted } from './store'

/** What the routes were made for, and the way to change it. */
export function TripSummary({ submitted, city }: { submitted: Submitted; city: City }) {
  const t = useT()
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
  const line = [
    day,
    `${formatClock(start_time, city.timezone)}–${formatClock(end_time, city.timezone)}`,
    transit ? t('prefs.transit') : t('prefs.walking'),
    t('trip.from', { name: pointName(submitted.startName, t.lang) }),
  ]
  return (
    <Link
      to="/plan"
      className="flex min-h-12 items-center gap-2.5 rounded-card bg-surface px-3 py-1"
    >
      <Icon name="sliders" size={20} />
      <span className="flex-1 text-footnote">{line.join(' · ')}</span>
      <span className="text-footnote font-bold underline">{t('trip.change')}</span>
    </Link>
  )
}
