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

/** What the traveller narrowed the places to: the recommended ones, some kinds, or nothing. */
export interface Filter {
  top: boolean
  categories: PoiCategory[]
}

/** Where a city opens: all of its places. */
export const EVERY_PLACE: Filter = { top: false, categories: [] }

/**
 * The places to show, most popular first. A search looks through every place of the picked kinds,
 * recommended or not, and puts the best matches first.
 */
export function browsePlaces(
  pois: PoiSummary[],
  query: string,
  { top, categories }: Filter,
): PoiSummary[] {
  const ofKind =
    categories.length === 0
      ? pois
      : pois.filter((poi) => poi.categories.some((c) => categories.includes(c)))
  const popular = [...ofKind].sort((a, b) => b.popularity - a.popularity)
  if (query.trim()) return searchPlaces(popular, query, { limit: popular.length })
  return top ? popular.filter((poi) => poi.recommended) : popular
}
