import type { Poi } from '@/api'
import { weekdayIn, weekdayOf } from '@/shared/lib/time'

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

/** Lower case without accents, so "poznan" finds "Poznań". Unicode has no plain form of "ł". */
const plain = (text: string) =>
  text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ł', 'l')

/** The places whose English or Polish name has every typed word, in the order given. */
export function findByName(pois: Poi[], typed: string): Poi[] {
  const words = plain(typed).split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  return pois.filter((poi) => {
    const names = plain(`${poi.name_en ?? ''} ${poi.name_pl ?? ''}`)
    return words.every((word) => names.includes(word))
  })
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

/** Whether the place is known to be closed all day on a date. */
export function closedOn(poi: Poi, date: string): boolean {
  return poi.opening_hours !== null && (poi.opening_hours[weekdayOf(date)] ?? []).length === 0
}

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
