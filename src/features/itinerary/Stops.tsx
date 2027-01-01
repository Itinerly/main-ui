import { useEffect, useRef } from 'react'
import type { PoiSummary } from '@/api'
import { categoryNames, PlaceInfo } from '@/features/places'
import { useT } from '@/shared/i18n'
import { formatMinutes } from '@/shared/lib/format'
import { formatClock } from '@/shared/lib/time'
import { cn } from '@/shared/lib/utils'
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

  return (
    <div ref={row}>
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className={cn(
          'flex min-h-tap w-full gap-2 rounded-xl py-1.5 text-left',
          open && 'bg-surface',
        )}
      >
        <span className="w-12 shrink-0 pt-0.5">
          <span className="block text-callout font-semibold">
            {formatClock(stop.arrival, timezone)}
          </span>
          <span className="block text-footnote text-ink-muted">
            {formatMinutes(stop.visitMinutes)}
          </span>
        </span>
        <span className="flex w-8 shrink-0 justify-center">
          <span
            aria-hidden
            style={{ background: color }}
            className="grid size-7 place-items-center rounded-chip text-[14px] font-bold text-on-route"
          >
            {stop.number}
          </span>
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
          {poi && (
            <span className="block text-callout text-ink-muted first-letter:uppercase">
              {categoryNames(poi, t)}
            </span>
          )}
        </span>
      </button>
      {open && (
        <PlaceInfo className="mt-1 mb-2 ml-14" id={stop.id} at={stop.arrival} timezone={timezone} />
      )}
    </div>
  )
}
