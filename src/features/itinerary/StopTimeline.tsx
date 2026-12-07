import { MapPin } from 'lucide-react'
import { Fragment } from 'react'
import { formatMinutes } from '@/shared/lib/format'
import { formatClock } from '@/shared/lib/time'
import { LegConnector } from './LegConnector'
import type { Day, Stop } from './model'

function StopMarker({ stop }: { stop: Stop }) {
  if (stop.kind !== 'place') {
    return (
      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-heading text-background">
        <MapPin className="size-3.5" aria-hidden />
      </span>
    )
  }
  return (
    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-(--route) text-xs font-bold text-on-color">
      {stop.number}
    </span>
  )
}

interface StopTimelineProps {
  day: Day
  timeZone: string
  onStopClick: (stop: Stop) => void
}

/** The day from start to end: each stop, and how you get to the next one. */
export function StopTimeline({ day, timeZone, onStopClick }: StopTimelineProps) {
  return (
    <ol className="flex flex-col">
      {day.stops.map((stop, i) => {
        const hop = day.hops[i]
        const time = formatClock(stop.kind === 'start' ? stop.departure : stop.arrival, timeZone)
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: start and end can share an id; order is fixed
          <Fragment key={`${stop.id}-${i}`}>
            <li>
              <button
                type="button"
                onClick={() => onStopClick(stop)}
                disabled={!stop.position}
                className="flex w-full items-start gap-3 rounded-lg p-1 text-left hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
              >
                <StopMarker stop={stop} />
                <span className="flex min-w-0 flex-col">
                  <span className="font-medium text-heading">{stop.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {stop.kind === 'start' ? `Leave ${time}` : `Arrive ${time}`}
                    {stop.kind === 'place' && ` · stay ${formatMinutes(stop.visitMinutes)}`}
                  </span>
                  {stop.waitMinutes >= 1 && (
                    <span className="text-xs text-warning">
                      Wait {formatMinutes(stop.waitMinutes)} for it to open
                    </span>
                  )}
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
