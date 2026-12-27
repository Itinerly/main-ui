import { useState } from 'react'
import type { Poi } from '@/api'
import { useT } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { descriptionOf, hoursOn } from './facts'
import { GooglePhotos } from './GooglePhotos'

/** What is known about a place. `at` is the visit, whose day the opening hours are for; now without it. */
export function PlaceDetails({
  poi,
  at,
  timezone,
  className,
}: {
  poi: Poi
  at?: string
  timezone: string
  className?: string
}) {
  const t = useT()
  const [onGoogleCard, setOnGoogleCard] = useState<string | null>(null)
  const description = descriptionOf(poi, t)
  const hours = at
    ? hoursOn(poi, at, timezone, t)
    : hoursOn(poi, new Date().toISOString(), timezone, t, t('explore.closed'))
  const { free_entry: free, wheelchair, good_for_children: children } = poi.attributes
  // Unknown is not "no": only what the backend knows is said.
  const notes = [
    free === true && t('stop.free'),
    free === false && t('stop.paid'),
    wheelchair && t(`stop.wheelchair.${wheelchair}`),
    children === true && t('stop.children'),
  ].filter(Boolean)
  return (
    <div className={cn('flex flex-col gap-1 rounded-card bg-surface p-3 text-callout', className)}>
      <GooglePhotos key={poi.id} poi={poi} onShown={setOnGoogleCard} />
      {description && <p>{description}</p>}
      {hours && (
        <p>
          <span className="text-ink-muted">{at ? t('stop.hours') : t('explore.today')} </span>
          {hours}
        </p>
      )}
      {poi.address && <p className="text-ink-muted">{poi.address}</p>}
      {notes.length > 0 && <p className="text-ink-muted">{notes.join(' · ')}</p>}
      {/* Google's card has its own link, to the very place; ours only searches for it. */}
      {onGoogleCard !== poi.id && (
        <a
          href={poi.google_maps_url}
          target="_blank"
          rel="noreferrer"
          className="flex min-h-tap items-center self-start font-semibold underline"
        >
          {t('stop.googleMaps')}
        </a>
      )}
    </div>
  )
}
