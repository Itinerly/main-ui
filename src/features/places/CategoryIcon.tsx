import type { PoiCategory } from '@/api'
import { Icon, type IconName } from '@/shared/ui/icon'

const ICONS: Partial<Record<PoiCategory, IconName>> = {
  museum: 'sights',
  historical_site: 'sights',
  landmark: 'sights',
  religious_site: 'church',
  park_garden: 'tree',
  nature: 'tree',
  viewpoint: 'eye',
  gallery: 'frame',
}

/** What stands where a place's picture would: the backend has no thumbnails. Decorative. */
export function CategoryIcon({ categories }: { categories: PoiCategory[] }) {
  const name = categories.map((category) => ICONS[category]).find(Boolean) ?? 'pin'
  return (
    <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-surface text-ink-muted">
      <Icon name={name} />
    </span>
  )
}
