import type { PoiSummary } from '@/api'
import { categoryNames, PlaceInfo, placeName } from '@/features/places'
import { useT } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { IconButton } from '@/shared/ui/button'

/** The place picked on the map: its name, and below it, scrolling, what is known of it. */
export function OpenPlace({
  poi,
  timezone,
  onClose,
  scrollClassName,
  detailsClassName,
}: {
  poi: PoiSummary
  timezone: string
  onClose: () => void
  scrollClassName?: string
  detailsClassName?: string
}) {
  const t = useT()
  return (
    <>
      <div className="flex shrink-0 items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-headline">{placeName(poi, t.lang)}</h2>
          <p className="text-footnote text-ink-muted">{categoryNames(poi, t)}</p>
        </div>
        <IconButton icon="close" label={t('common.close')} onClick={onClose} />
      </div>
      <div className={cn('overflow-y-auto', scrollClassName)}>
        <PlaceInfo id={poi.id} timezone={timezone} className={detailsClassName} />
      </div>
    </>
  )
}
