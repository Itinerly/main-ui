import type { PoiCategory } from '@/api'
import type { MessageKey } from '@/shared/i18n'

/**
 * What the traveller can say they like, by the key of their name, and the backend's categories each
 * stands for. The design also had Food and Shopping; the backend has no such categories, so
 * they are left out rather than offered and ignored.
 */
export const INTERESTS = [
  { id: 'history', label: 'interest.history', categories: ['historical_site'] },
  {
    id: 'architecture',
    label: 'interest.architecture',
    categories: ['landmark', 'religious_site'],
  },
  { id: 'museums', label: 'interest.museums', categories: ['museum'] },
  { id: 'parks', label: 'interest.parks', categories: ['park_garden', 'nature'] },
  { id: 'art', label: 'interest.art', categories: ['gallery', 'performing_arts'] },
  { id: 'viewpoints', label: 'interest.viewpoints', categories: ['viewpoint'] },
] as const satisfies { id: string; label: MessageKey; categories: PoiCategory[] }[]

export type InterestId = (typeof INTERESTS)[number]['id']

/** The categories for the interests picked; none picked means no preference. */
export function categoriesOf(picked: InterestId[]): PoiCategory[] {
  const categories = INTERESTS.filter((i) => picked.includes(i.id)).flatMap(
    (i) => i.categories as readonly PoiCategory[],
  )
  return [...new Set(categories)]
}
