import type { Poi } from '@/api'
import { weekdayIn } from '@/shared/lib/time'

export function poiName(poi: Poi): string {
  return poi.name_en ?? poi.name_pl ?? 'Unnamed place'
}

/** How well known a place is: monthly Wikipedia views, then the number of wikis about it. */
export function popularity(poi: Poi): number {
  const stats = poi.statistics
  if (!stats) return 0
  const views = (stats.pageviews_en_monthly_median ?? 0) + (stats.pageviews_pl_monthly_median ?? 0)
  return views + stats.wikidata_sitelinks * 10
}

export type TodayHours =
  | { kind: 'unknown' }
  | { kind: 'closed' }
  | { kind: 'open'; windows: { start: string; end: string }[] }

/** Opening hours for today in the place's own timezone. */
export function todayHours(poi: Poi, now = new Date()): TodayHours {
  if (!poi.opening_hours) return { kind: 'unknown' }
  const windows = poi.opening_hours[weekdayIn(poi.timezone, now)] ?? []
  if (windows.length === 0) return { kind: 'closed' }
  return {
    kind: 'open',
    windows: windows.map((w) => ({ start: w.start.slice(0, 5), end: w.end.slice(0, 5) })),
  }
}
