import type { T } from '@/shared/i18n'
import { formatDistance, formatMinutes } from '@/shared/lib/format'
import type { Route } from './model'

/** `'5 h 30 min · 6 stops · 1.3 km'`: how much there is to a route, in one line. */
export function routeSummary(route: Route, t: T): string {
  return [
    formatMinutes(route.totals.minutes),
    t('summary.stops', { count: route.stops.length }),
    route.totals.meters > 0 && formatDistance(route.totals.meters, t.lang),
  ]
    .filter(Boolean)
    .join(' · ')
}
