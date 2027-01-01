import { queryOptions, useQuery } from '@tanstack/react-query'
import { getCityPois, getPoi, type PoiSummary } from '@/api'
import type { City } from '@/features/city'
import { fold } from '@/features/city'
import type { Lang } from '@/shared/i18n'

/** A place the traveller picked, kept by id with the name they saw. */
export interface PlaceRef {
  id: string
  name: string
}

/** The city's places. The backend has no search, so the app loads them once and searches here. */
export const poisQuery = (city: City) =>
  queryOptions({
    queryKey: ['pois', city.slug],
    queryFn: ({ signal }) => getCityPois(city.slug, signal),
    staleTime: 60 * 60_000,
  })

/** What is known of one place, asked for when it is opened. */
export const poiQuery = (id: string) =>
  queryOptions({
    queryKey: ['poi', id],
    queryFn: ({ signal }) => getPoi(id, signal),
    staleTime: 60 * 60_000,
  })

export function usePois(city: City): PoiSummary[] | undefined {
  return useQuery(poisQuery(city)).data
}

/**
 * The place's name in the interface's language, or in the other when it has none. The backend
 * often has only one: the Polish name is the place's own.
 */
export function placeName(
  poi: Pick<PoiSummary, 'id' | 'name_en' | 'name_pl'>,
  lang: Lang = 'en',
): string {
  const [first, second] = lang === 'pl' ? [poi.name_pl, poi.name_en] : [poi.name_en, poi.name_pl]
  return first ?? second ?? poi.id
}

/** What a visit takes when the backend knows nothing better. */
const DEFAULT_VISIT_MINUTES = 45

export function visitMinutes(poi: PoiSummary): number {
  return poi.visit_duration_m ?? DEFAULT_VISIT_MINUTES
}

/** Places whose name has what was typed in it, accents and case aside, best matches first. */
export function searchPlaces(
  pois: PoiSummary[],
  query: string,
  { exclude = [], limit = 6 }: { exclude?: string[]; limit?: number } = {},
): PoiSummary[] {
  const needle = fold(query.trim())
  if (!needle) return []
  const taken = new Set(exclude)
  const hits: { poi: PoiSummary; rank: number }[] = []
  for (const poi of pois) {
    if (taken.has(poi.id)) continue
    const names = [poi.name_en, poi.name_pl].filter((n): n is string => !!n).map(fold)
    const at = Math.min(...names.map((n) => (n.includes(needle) ? n.indexOf(needle) : Infinity)))
    if (Number.isFinite(at)) hits.push({ poi, rank: at })
  }
  // Names that start with it come first, then the order the backend gave.
  return hits
    .sort((a, b) => a.rank - b.rank)
    .slice(0, limit)
    .map(({ poi }) => poi)
}
