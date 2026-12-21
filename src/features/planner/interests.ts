import type { PoiCategory } from '@/api'

/**
 * What the traveller can say they like, in the design's words, and the backend's categories each
 * stands for. The design also had Food and Shopping; the backend has no such categories, so
 * they are left out rather than offered and ignored.
 */
export const INTERESTS = [
  { id: 'history', label: 'History', categories: ['historical_site'] },
  { id: 'architecture', label: 'Architecture', categories: ['landmark', 'religious_site'] },
  { id: 'museums', label: 'Museums', categories: ['museum'] },
  { id: 'parks', label: 'Parks', categories: ['park_garden', 'nature'] },
  { id: 'art', label: 'Art', categories: ['gallery', 'performing_arts'] },
  { id: 'viewpoints', label: 'Viewpoints', categories: ['viewpoint'] },
] as const satisfies { id: string; label: string; categories: PoiCategory[] }[]

export type InterestId = (typeof INTERESTS)[number]['id']

/** The categories for the interests picked; none picked means no preference. */
export function categoriesOf(picked: InterestId[]): PoiCategory[] {
  const categories = INTERESTS.filter((i) => picked.includes(i.id)).flatMap(
    (i) => i.categories as readonly PoiCategory[],
  )
  return [...new Set(categories)]
}
