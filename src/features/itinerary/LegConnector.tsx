import { contrastingInk } from '@/shared/lib/colors'
import { formatDistance, formatMinutes } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import type { Hop, Leg } from './model'

/** The line number as posted on the vehicle, in the operator's colour when known. */
function LineBadge({ leg }: { leg: Leg }) {
  const color = leg.line?.color
  return (
    <span
      className={cn(
        'inline-flex min-w-7 justify-center rounded-full px-2 py-0.5 text-xs font-bold',
        !color && 'bg-(--route) text-on-color',
      )}
      style={color ? { background: color, color: contrastingInk(color) } : undefined}
    >
      {leg.line?.name}
    </span>
  )
}

/**
 * No departure clock times on purpose: every hop is routed at one departure time, so a
 * boarding time would be right for the first hop of the day and wrong for the others.
 */
function Ride({ leg }: { leg: Leg }) {
  const line = leg.line
  return (
    <li className="flex items-start gap-2">
      <LineBadge leg={leg} />
      <div className="flex min-w-0 flex-col">
        <span>
          {leg.vehicle}
          {line?.headsign && (
            <span className="text-muted-foreground"> towards {line.headsign}</span>
          )}
        </span>
        <span className="text-xs text-muted-foreground">
          {line?.fromStop && line.toStop && `${line.fromStop} → ${line.toStop} · `}
          {formatMinutes(leg.minutes)}
        </span>
      </div>
    </li>
  )
}

/** What happens between two stops: a dotted rail for walking, solid for riding. */
export function LegConnector({ hop }: { hop: Hop }) {
  const unrouted = hop.legs.length === 0
  const estimated = hop.legs.some((leg) => leg.estimated)
  const rides = hop.legs.filter((leg) => leg.mode === 'ride')
  const walkMinutes = hop.legs
    .filter((leg) => leg.mode === 'walk')
    .reduce((sum, leg) => sum + leg.minutes, 0)

  return (
    <div
      className={cn(
        'ml-3 flex flex-col gap-2 border-l-2 py-3 pl-6 text-sm',
        unrouted || estimated
          ? 'border-dashed border-warning'
          : rides.length > 0
            ? 'border-(--route)'
            : 'border-dotted border-muted-foreground/60',
      )}
    >
      <span className="text-muted-foreground">
        {formatMinutes(hop.minutes)}
        {hop.meters > 0 && ` · ${formatDistance(hop.meters)}`}
        {rides.length > 0 && walkMinutes >= 1 && ` · ${formatMinutes(walkMinutes)} walking`}
        {!unrouted && rides.length === 0 && ' on foot'}
      </span>
      {unrouted && <span className="text-warning">No route was found for this part.</span>}
      {estimated && <span className="text-warning">Estimated: part of this was not routed.</span>}
      {rides.length > 0 && (
        <ul className="flex flex-col gap-2">
          {rides.map((leg, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: legs have no id; their order never changes
            <Ride key={`${leg.line?.name}-${i}`} leg={leg} />
          ))}
        </ul>
      )}
    </div>
  )
}
