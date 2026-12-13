import { Fragment, type ReactNode, useEffect, useRef } from 'react'
import { formatMinutes } from '@/shared/lib/format'
import { formatClock } from '@/shared/lib/time'
import { cn } from '@/shared/lib/utils'
import { stopKey, useStopInView } from './inView'
import { LegConnector } from './LegConnector'
import type { Day, Stop } from './model'
import { useScrolledTo } from './useScrolledTo'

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
  onReadOn: () => void
  /** What to show at the end of a place's row, such as that it was picked as a must. */
  stopMark?: (stop: Stop) => ReactNode
}

/**
 * The day from start to end: each stop, in a box of its own on wide screens, and how you get to the
 * next one. The stop scrolled to or clicked lights up here, and on the map, which centres on it.
 */
export function StopTimeline({
  day,
  timeZone,
  selectedId,
  onStopClick,
  onReadOn,
  stopMark,
}: StopTimelineProps) {
  const inView = useStopInView((s) => s.key)
  const litKey = selectedId ?? inView
  const list = useRef<HTMLOListElement>(null)
  const view = useStopInView((s) => s.view)
  const clicked = useStopInView((s) => (s.by === 'scroll' ? null : s.key))
  useScrolledTo(
    list,
    (key, byHand) => {
      // Only scrolling by hand reads on past a stop that was clicked.
      if (!byHand && (selectedId || useStopInView.getState().by !== 'scroll')) return
      if (selectedId) onReadOn()
      view(key)
    },
    clicked,
    (key) => {
      const stop = day.stops.find((s) => stopKey(s) === key)
      if (stop) onStopClick(stop)
    },
  )
  useEffect(() => () => view(null), [view])

  return (
    <ol ref={list} className="flex flex-col">
      {day.stops.map((stop, i) => {
        const hop = day.hops[i]
        const time = formatClock(stop.kind === 'start' ? stop.departure : stop.arrival, timeZone)
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: start and end can share an id; order is fixed
          <Fragment key={`${stop.id}-${i}`}>
            <li data-item={stopKey(stop)}>
              <button
                type="button"
                onClick={() => onStopClick(stop)}
                disabled={!stop.position}
                aria-pressed={stop.kind === 'place' ? stop.id === selectedId : undefined}
                className={cn(
                  'flex w-full items-center gap-3 rounded-card border px-3.5 py-2 text-left text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-ring max-md:px-2 max-md:py-1.5 md:bg-card',
                  stopKey(stop) === litKey
                    ? 'border-(--route) bg-card'
                    : 'border-transparent md:border-card-border enabled:hover:border-edge enabled:hover:bg-raised',
                )}
              >
                <StopMarker stop={stop} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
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
                {stop.kind === 'place' && stopMark?.(stop)}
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
