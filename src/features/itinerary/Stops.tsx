import { useEffect, useRef } from 'react'
import type { Poi } from '@/api'
import { useT } from '@/shared/i18n'
import { formatMinutes } from '@/shared/lib/format'
import { formatClock } from '@/shared/lib/time'
import { MustStar } from '@/shared/ui/icon'
import type { Stop } from './model'
import { categoryNames, descriptionOf, hoursOn } from './stopFacts'

/**
 * One stop of a route: when, what it is and for how long, and on a tap the rest of what is known.
 * `poi` is undefined while the places load, or offline; the stop then shows what the route says.
 */
export function StopRow({
  stop,
  poi,
  timezone,
  color,
  must = false,
  open,
  onToggle,
}: {
  stop: Stop
  poi: Poi | undefined
  timezone: string
  color: string
  /** The traveller asked for this place. */
  must?: boolean
  open: boolean
  onToggle: () => void
}) {
  const t = useT()
  const row = useRef<HTMLDivElement>(null)
  // Its pin may have been tapped on the map while the row was out of sight.
  useEffect(() => {
    if (open) row.current?.scrollIntoView({ block: 'nearest' })
  }, [open])

  const facts = [
    `${formatClock(stop.arrival, timezone)}–${formatClock(stop.departure, timezone)}`,
    formatMinutes(stop.visitMinutes),
    poi && categoryNames(poi, t),
  ]
  return (
    <div ref={row}>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex min-h-tap w-full items-center gap-3 text-left"
      >
        <span
          aria-hidden
          style={{ background: color }}
          className="grid size-6 shrink-0 place-items-center rounded-chip text-[13px] font-bold text-on-route"
        >
          {stop.number}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-headline">
            {stop.name}
            {must && (
              <span className="ml-1.5 inline-block align-[-2px]">
                <MustStar />
              </span>
            )}
          </span>
          <span className="block text-callout text-ink-muted">
            {facts.filter(Boolean).join(' · ')}
          </span>
        </span>
      </button>
      {open && poi && <Details poi={poi} at={stop.arrival} timezone={timezone} />}
    </div>
  )
}

function Details({ poi, at, timezone }: { poi: Poi; at: string; timezone: string }) {
  const t = useT()
  const description = descriptionOf(poi, t)
  const hours = hoursOn(poi, at, timezone, t)
  const { free_entry: free, wheelchair, good_for_children: children } = poi.attributes
  // Unknown is not "no": only what the backend knows is said.
  const notes = [
    free === true && t('stop.free'),
    free === false && t('stop.paid'),
    wheelchair && t(`stop.wheelchair.${wheelchair}`),
    children === true && t('stop.children'),
  ].filter(Boolean)
  return (
    <div className="mt-1 mb-2 ml-9 flex flex-col gap-1 rounded-card bg-surface p-3 text-callout">
      {description && <p>{description}</p>}
      {hours && (
        <p>
          <span className="text-ink-muted">{t('stop.hours')} </span>
          {hours}
        </p>
      )}
      {poi.address && <p className="text-ink-muted">{poi.address}</p>}
      {notes.length > 0 && <p className="text-ink-muted">{notes.join(' · ')}</p>}
      <a
        href={poi.google_maps_url}
        target="_blank"
        rel="noreferrer"
        className="flex min-h-tap items-center self-start font-semibold underline"
      >
        {t('stop.googleMaps')}
      </a>
    </div>
  )
}
