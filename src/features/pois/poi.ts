import type { Poi } from '@/api'
import { weekdayIn } from '@/shared/lib/time'

export function poiName(poi: Poi): string {
  return poi.name_en ?? poi.name_pl ?? 'Unnamed place'
}

function sitelinks(poi: Poi): number {
  return poi.statistics?.wikidata_sitelinks ?? 0
}

function monthlyViews(poi: Poi): number {
  const stats = poi.statistics
  return (stats?.pageviews_en_monthly_median ?? 0) + (stats?.pageviews_pl_monthly_median ?? 0)
}

/**
 * Places, best known first. The API gives places no score of their own, so this ranks by
 * popularity: how many Wikipedias have an article on the place, then how often those are read.
 */
export function byPopularity(pois: Poi[]): Poi[] {
  return [...pois].sort(
    (a, b) =>
      sitelinks(b) - sitelinks(a) ||
      monthlyViews(b) - monthlyViews(a) ||
      poiName(a).localeCompare(poiName(b)),
  )
}

/** `'60 min'`: how long people usually stay, or null when unknown. */
export function typicalVisit(poi: Poi): string | null {
  const visit = poi.visit_duration
  return visit ? `${Math.round(visit.avg_m)} min` : null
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
