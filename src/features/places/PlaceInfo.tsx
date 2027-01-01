import { useQuery } from '@tanstack/react-query'
import { useT } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { PlaceDetails } from './PlaceDetails'
import { poiQuery } from './places'

/** `PlaceDetails` of a place known by its id: the city's list does not carry them. */
export function PlaceInfo({
  id,
  at,
  timezone,
  className,
}: {
  id: string
  at?: string
  timezone: string
  className?: string
}) {
  const t = useT()
  const { data: poi, isError, refetch } = useQuery(poiQuery(id))
  if (poi) {
    return <PlaceDetails poi={poi} at={at} timezone={timezone} className={className} />
  }
  return (
    <div className={cn('rounded-card bg-surface p-3 text-callout text-ink-muted', className)}>
      {isError ? (
        <button type="button" className="min-h-tap underline" onClick={() => void refetch()}>
          {t('place.failed')}
        </button>
      ) : (
        t('place.loading')
      )}
    </div>
  )
}
