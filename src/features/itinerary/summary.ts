import { counted, formatDistance, formatMinutes } from '@/shared/lib/format'
import type { Route } from './model'

/** `'5 h 30 min · 6 stops · 1.3 km'`: how much there is to a route, in one line. */
export function routeSummary(route: Route): string {
  return [
    formatMinutes(route.totals.minutes),
    counted(route.stops.length, 'stop'),
    route.totals.meters > 0 && formatDistance(route.totals.meters),
  ]
    .filter(Boolean)
    .join(' · ')
}
