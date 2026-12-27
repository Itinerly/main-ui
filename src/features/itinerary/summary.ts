import type { T } from '@/shared/i18n'
import { formatDistance, formatMinutes } from '@/shared/lib/format'
import type { Hop, Route } from './model'

/** `'6 min · 450 m'`: how far the next place is; null when the backend found no way to say. */
export function hopSummary(hop: Hop, t: T): string | null {
  if (hop.legs.length === 0) return null
  return [formatMinutes(hop.minutes), hop.meters > 0 && formatDistance(hop.meters, t.lang)]
    .filter(Boolean)
    .join(' · ')
}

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
