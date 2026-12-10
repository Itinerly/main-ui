import { Fragment, useEffect, useRef } from 'react'
import { formatMinutes } from '@/shared/lib/format'
import { formatClock } from '@/shared/lib/time'
import { cn } from '@/shared/lib/utils'
import { useStopHover } from './hover'
import { LegConnector } from './LegConnector'
import type { Day, Stop } from './model'

const ENDPOINT_MARK = { start: 'S', end: 'E' } as const

function StopMarker({ stop }: { stop: Stop }) {
  const place = stop.kind === 'place'
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-[30px] shrink-0 place-items-center rounded-full text-[13px] font-semibold',
        place
          ? 'bg-(--route) text-on-color'
          : 'border-[1.5px] border-marker-ring bg-panel text-foreground',
      )}
    >
      {stop.kind === 'place' ? stop.number : ENDPOINT_MARK[stop.kind]}
    </span>
  )
}

interface StopTimelineProps {
  day: Day
  timeZone: string
  /** The place whose card is open on the map. */
  selectedId: string | null
  onStopClick: (stop: Stop) => void
  /** The cursor or keyboard focus entered a stop (null: it left). */
  onStopHover: (stop: Stop | null) => void
}

/**
 * The day from start to end: each stop in its own box, and how you get to the next one. A
 * place hovered on the map lights up here too, and scrolls into view.
 */
export function StopTimeline({
  day,
  timeZone,
  selectedId,
  onStopClick,
  onStopHover,
}: StopTimelineProps) {
  const hoveredId = useStopHover((s) => s.id)
  const hoverSource = useStopHover((s) => s.source)
  const list = useRef<HTMLOListElement>(null)

  useEffect(() => {
    if (!hoveredId || hoverSource !== 'map') return
    list.current
      ?.querySelector(`[data-stop="${CSS.escape(hoveredId)}"]`)
      ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [hoveredId, hoverSource])

  return (
    <ol ref={list} className="flex flex-col">
      {day.stops.map((stop, i) => {
        const hop = day.hops[i]
        const time = formatClock(stop.kind === 'start' ? stop.departure : stop.arrival, timeZone)
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: start and end can share an id; order is fixed
          <Fragment key={`${stop.id}-${i}`}>
            <li data-stop={stop.id}>
              <button
                type="button"
                onClick={() => onStopClick(stop)}
                onMouseEnter={() => onStopHover(stop)}
                onMouseLeave={() => onStopHover(null)}
                onFocus={() => onStopHover(stop)}
                onBlur={() => onStopHover(null)}
                disabled={!stop.position}
                aria-pressed={stop.kind === 'place' ? stop.id === selectedId : undefined}
                className={cn(
                  'flex w-full items-center gap-3.5 rounded-card border bg-card px-4 py-3.5 text-left text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-ring',
                  stop.kind === 'place' && stop.id === selectedId
                    ? 'border-(--route)'
                    : stop.kind === 'place' && stop.id === hoveredId
                      ? 'border-edge bg-raised'
                      : 'border-card-border enabled:hover:border-edge enabled:hover:bg-raised',
                )}
              >
                <StopMarker stop={stop} />
                <span className="flex min-w-0 flex-col gap-[3px]">
                  <span className="text-[15px] leading-[1.3] font-medium">{stop.name}</span>
                  <span className="text-[13px] text-muted-foreground">
                    {stop.kind === 'start' ? `Leave ${time}` : `Arrive ${time}`}
                    {stop.kind === 'place' && ` · Stay ${formatMinutes(stop.visitMinutes)}`}
                    {stop.waitMinutes >= 1 && (
                      <span className="text-warning">
                        {' '}
                        · Wait {formatMinutes(stop.waitMinutes)}
                        <span className="sr-only"> for it to open</span>
                      </span>
                    )}
                  </span>
                </span>
              </button>
            </li>
            {hop && (
              <li aria-label={`Travel to ${day.stops[i + 1]?.name}`}>
                <LegConnector hop={hop} />
              </li>
            )}
          </Fragment>
        )
      })}
    </ol>
  )
}
