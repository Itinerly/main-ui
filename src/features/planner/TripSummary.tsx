import { Link } from '@tanstack/react-router'
import type { City } from '@/features/city'
import { useT } from '@/shared/i18n'
import { Icon } from '@/shared/ui/icon'
import type { Submitted } from './store'
import { tripLine } from './tripLine'

/** What the routes were made for, and the way to change it. */
export function TripSummary({ submitted, city }: { submitted: Submitted; city: City }) {
  const t = useT()
  return (
    <Link
      to="/plan"
      className="flex min-h-12 items-center gap-2.5 rounded-card bg-surface px-3 py-1"
    >
      <Icon name="sliders" size={20} />
      <span className="flex-1 text-footnote">{tripLine(submitted, city, t)}</span>
      <span className="text-footnote font-bold underline">{t('trip.change')}</span>
    </Link>
  )
}
