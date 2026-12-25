import type { ComponentProps, Ref } from 'react'
import { routeColor } from '@/shared/lib/colors'
import { formatDistance, formatMinutes } from '@/shared/lib/format'
import { formatClock } from '@/shared/lib/time'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Icon, type IconName, MustStar } from '@/shared/ui/icon'
import { RouteLoader } from '@/shared/ui/loader'
import { RouteBadge } from '@/shared/ui/route-badge'
import type { Hop, Route } from './model'
import { routeLetter } from './names'
import { routeSummary } from './summary'

/** The panel that rises from the bottom of the map; on desktop it is a column at its left. */
export function Sheet({ className, ...rest }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'absolute inset-x-0 bottom-0 flex flex-col gap-2 rounded-t-sheet bg-bg px-4 pt-4 pb-safe shadow-float lg:inset-y-0 lg:right-auto lg:w-[420px] lg:overflow-y-auto lg:rounded-none lg:px-6 lg:pt-16',
        className,
      )}
      {...rest}
    />
  )
}

/** Routes are being built. */
export function GeneratingSheet({ onCancel }: { onCancel: () => void }) {
  return (
    <Sheet role="status" className="items-center gap-2 pt-2 text-center lg:justify-center">
      <RouteLoader />
      <div className="text-headline">Building routes</div>
      <p className="text-callout text-ink-muted">Checking opening hours and walking times.</p>
      <Button variant="quiet" onClick={onCancel} className="w-full">
        Cancel
      </Button>
    </Sheet>
  )
}

/** Screen 5: the routes to choose from. */
export function RoutesSheet({
  routes,
  names,
  cityName,
  selected,
  onSelect,
  onOpen,
  sheetRef,
}: {
  routes: Route[]
  names: string[]
  cityName: string
  selected: number
  onSelect: (index: number) => void
  onOpen: () => void
  /** For measuring how much of the map the sheet covers. */
  sheetRef?: Ref<HTMLDivElement>
}) {
  return (
    <Sheet ref={sheetRef}>
      <h1 className="text-title">
        {routes.length === 1 ? 'One route' : `${spelled(routes.length)} routes`} through {cityName}
      </h1>
      {routes.map((route, i) => {
        const on = i === selected
        return (
          <button
            key={`${route.start.at}-${route.stops.map((s) => s.id).join()}`}
            type="button"
            aria-pressed={on}
            onClick={() => onSelect(i)}
            style={on ? { borderColor: routeColor(i) } : undefined}
            className={cn(
              'flex min-h-16 items-center gap-3 rounded-card bg-bg p-3 text-left',
              on ? 'border-2' : 'border border-hairline',
            )}
          >
            <RouteBadge letter={routeLetter(i)} color={routeColor(i)} />
            <span className="flex-1">
              <span className="block text-headline">{names[i]}</span>
              <span className="block text-callout text-ink-muted">{routeSummary(route)}</span>
            </span>
          </button>
        )
      })}
      <Button onClick={onOpen}>View route {routeLetter(selected)}</Button>
    </Sheet>
  )
}

const NUMBER_WORDS = [
  'Zero',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
]
const spelled = (n: number) => NUMBER_WORDS[n] ?? String(n)

/** What a hop is, in a few words: "6 min walk, 450 m", or "9 min by tram 4, 2.1 km". */
export function hopText(hop: Hop): string {
  const rides = hop.legs.filter((leg) => leg.mode === 'ride')
  const how =
    rides.length === 0
      ? 'walk'
      : `by ${rides.map((r) => [r.vehicle?.toLowerCase(), r.line].filter(Boolean).join(' ')).join(', then ')}`
  const distance = hop.meters > 0 ? `, ${formatDistance(hop.meters)}` : ''
  return `${formatMinutes(hop.minutes)} ${how}${distance}`
}

/** Screen 6: one route, stop by stop. */
export function TimelineSheet({
  route,
  name,
  index,
  timezone,
  startName,
  endName,
  mustIds,
  saved,
  onSave,
}: {
  route: Route
  name: string
  index: number
  timezone: string
  /** Where the day starts and ends: the traveller's own points, not places. */
  startName: string
  endName: string
  /** Places the traveller asked for, marked with a star. */
  mustIds: string[]
  saved: boolean
  onSave: () => void
}) {
  const color = routeColor(index)
  const clock = (iso: string) => formatClock(iso, timezone)
  return (
    <Sheet className="top-[236px] gap-3 overflow-hidden lg:top-0">
      <div className="mb-1 flex items-center gap-3 rounded-card bg-surface p-3">
        <RouteBadge letter={routeLetter(index)} color={color} />
        <div>
          <h1 className="text-title">{name}</h1>
          <p className="text-callout text-ink-muted">
            {clock(route.start.at)}–{clock(route.end.at)} ·{' '}
            {routeSummary(route).split(' · ').slice(1).join(' · ')}
          </p>
        </div>
      </div>
      <ol className="flex-1 overflow-y-auto">
        <li>
          <Waypoint
            name={startName}
            text={`Leave at ${clock(route.start.at)}`}
            color={color}
            icon="pin"
          />
          {route.hops[0] && <HopLine hop={route.hops[0]} color={color} />}
        </li>
        {route.stops.map((stop, i) => {
          return (
            <li key={stop.id}>
              <div className="flex items-center gap-3">
                <span
                  aria-hidden
                  style={{ background: color }}
                  className="grid size-6 shrink-0 place-items-center rounded-chip text-[13px] font-bold text-on-route"
                >
                  {stop.number}
                </span>
                <div className="flex-1">
                  <div className="text-headline">
                    {stop.name}
                    {mustIds.includes(stop.id) && (
                      <span className="ml-1.5 inline-block align-[-2px]">
                        <MustStar />
                      </span>
                    )}
                  </div>
                  <div className="text-callout text-ink-muted">
                    {clock(stop.arrival)}–{clock(stop.departure)}
                  </div>
                </div>
              </div>
              {route.hops[i + 1] && <HopLine hop={route.hops[i + 1] as Hop} color={color} />}
            </li>
          )
        })}
        <li>
          <Waypoint
            name={endName}
            text={`Back at ${clock(route.end.at)}`}
            color={color}
            icon="pin"
          />
        </li>
      </ol>
      <Button onClick={onSave} disabled={saved}>
        {saved ? 'Saved on this device' : 'Save route'}
      </Button>
    </Sheet>
  )
}

/** The day's own start or end: a ring, not a numbered stop, since it is not a place to visit. */
function Waypoint({
  name,
  text,
  color,
  icon,
}: {
  name: string
  text: string
  color: string
  icon: IconName
}) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden
        style={{ borderColor: color, color }}
        className="grid size-6 shrink-0 place-items-center rounded-chip border-2 bg-bg"
      >
        <Icon name={icon} size={12} />
      </span>
      <div className="flex-1">
        <div className="text-headline">{name}</div>
        <div className="text-callout text-ink-muted">{text}</div>
      </div>
    </div>
  )
}

function HopLine({ hop, color }: { hop: Hop; color: string }) {
  return (
    <div className="ml-[11px] border-l-2 py-1 pl-6" style={{ borderColor: color }}>
      <span className="text-footnote text-ink-muted">{hopText(hop)}</span>
    </div>
  )
}
