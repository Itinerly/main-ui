import type { PoiCategory, PoiSummary } from '@/api'
import { searchPlaces } from '@/features/places'

/** The categories the places have, most common first, with how many places each has. */
export function categoryCounts(pois: PoiSummary[]): { category: PoiCategory; count: number }[] {
  const counts = new Map<PoiCategory, number>()
  for (const poi of pois) {
    for (const category of new Set(poi.categories)) {
      counts.set(category, (counts.get(category) ?? 0) + 1)
    }
  }
  return [...counts]
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category))
}

/** Places of any of the categories whose name has the query in it. Nothing asked for is every place. */
export function browsePlaces(
  pois: PoiSummary[],
  query: string,
  categories: PoiCategory[],
): PoiSummary[] {
  const ofKind =
    categories.length === 0
      ? pois
      : pois.filter((poi) => poi.categories.some((c) => categories.includes(c)))
  return query.trim() ? searchPlaces(ofKind, query, { limit: ofKind.length }) : ofKind
}
