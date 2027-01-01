import { useEffect, useRef } from 'react'
import type { PoiSummary } from '@/api'
import { categoryNames, PlaceInfo } from '@/features/places'
import { useT } from '@/shared/i18n'
import { formatMinutes } from '@/shared/lib/format'
import { formatClock } from '@/shared/lib/time'
import { MustStar } from '@/shared/ui/icon'
import type { Stop } from './model'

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
  poi: PoiSummary | undefined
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
    !!stop.waitMinutes && t('stop.wait', { time: formatMinutes(stop.waitMinutes) }),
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
      {open && (
        <PlaceInfo className="mt-1 mb-2 ml-9" id={stop.id} at={stop.arrival} timezone={timezone} />
      )}
    </div>
  )
}
