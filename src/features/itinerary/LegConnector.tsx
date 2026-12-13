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
        'inline-flex min-w-7 justify-center rounded-badge px-[9px] py-[3px] text-xs font-bold',
        !color && 'bg-(--route) text-on-color',
      )}
      style={color ? { background: color, color: contrastingInk(color) } : undefined}
    >
      {leg.line?.name}
    </span>
  )
}

const joined = (...parts: (string | false | null | undefined)[]) =>
  parts.filter(Boolean).join(' · ')

/**
 * No departure clock times on purpose: every hop is routed at one departure time, so a
 * boarding time would be right for the first hop of the day and wrong for the others.
 */
function Ride({ leg }: { leg: Leg }) {
  const line = leg.line
  const detail = joined(
    line?.headsign && `towards ${line.headsign}`,
    line?.fromStop && line.toStop && `${line.fromStop} → ${line.toStop}`,
  )
  return (
    <div className="flex flex-col gap-1">
      <span className="flex items-center gap-2 text-[13px] text-secondary-foreground">
        <LineBadge leg={leg} />
        {joined(
          leg.vehicle,
          formatMinutes(leg.minutes),
          leg.meters > 0 && formatDistance(leg.meters),
        )}
      </span>
      {detail && <span className="text-[12.5px] text-label">{detail}</span>}
    </div>
  )
}

/**
 * What happens between two stops. The rail lines up with the stop markers above and below:
 * solid in the route's colour for a ride, dashed for walking, dotted orange where the route
 * is only estimated.
 */
export function LegConnector({ hop }: { hop: Hop }) {
  const unrouted = hop.legs.length === 0
  const estimated = hop.legs.some((leg) => leg.estimated)
  const rides = hop.legs.filter((leg) => leg.mode === 'ride')
  const walks = hop.legs.filter((leg) => leg.mode === 'walk')
  const walkMinutes = walks.reduce((sum, leg) => sum + leg.minutes, 0)
  const walkMeters = walks.reduce((sum, leg) => sum + leg.meters, 0)

  return (
    <div
      className={cn(
        // So far in that the 2px rail sits under the centre of the 30px markers.
        'ml-[23px] flex flex-col gap-1 border-l-2 pl-[26px] max-md:py-1 md:ml-[29px] md:py-2',
        unrouted || estimated
          ? 'border-dotted border-warning'
          : rides.length > 0
            ? 'border-solid border-(--route)'
            : 'border-dashed border-rail',
      )}
    >
      {unrouted ? (
        <span className="text-[13px] text-warning">
          No route found · about {formatMinutes(hop.minutes)}
        </span>
      ) : (
        <>
          {rides.map((leg, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: legs have no id; their order never changes
            <Ride key={`${leg.line?.name}-${i}`} leg={leg} />
          ))}
          {(rides.length === 0 || walkMinutes >= 1) && (
            <span className="text-[13px] text-secondary-foreground">
              {joined(
                'Walk',
                formatMinutes(rides.length === 0 ? hop.minutes : walkMinutes),
                walkMeters > 0 && formatDistance(walkMeters),
              )}
            </span>
          )}
          {estimated && (
            <span className="text-[12.5px] text-warning">
              Estimated: part of this was not routed.
            </span>
          )}
        </>
      )}
    </div>
  )
}
