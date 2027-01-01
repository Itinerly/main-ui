import type { ComponentProps, ReactNode, Ref } from 'react'
import type { PoiSummary } from '@/api'
import type { PlaceRef } from '@/features/places'
import { type T, useT } from '@/shared/i18n'
import { routeColor } from '@/shared/lib/colors'
import { formatDistance, formatMinutes } from '@/shared/lib/format'
import { useDesktop } from '@/shared/lib/layout'
import { formatClock } from '@/shared/lib/time'
import { cn } from '@/shared/lib/utils'
import { Button, IconButton } from '@/shared/ui/button'
import { Icon } from '@/shared/ui/icon'
import { RouteBadge } from '@/shared/ui/route-badge'
import type { Hop, Route, Stop } from './model'
import { routeLetter } from './names'
import { StopRow } from './Stops'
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

/** `'1:05'`. */
const asClock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

/** Routes are being built. */
export function GeneratingSheet({
  progress,
  onCancel,
  sheetRef,
}: {
  progress: {
    elapsedSeconds: number
    /** Approximate; null once the estimate has run out. */
    secondsLeft: number | null
    /** How full the bar is, 0 to 1. */
    fraction: number
    /** A second try, with fewer places, after the first ran out of time. */
    lighter: boolean
  }
  onCancel: () => void
  sheetRef?: Ref<HTMLDivElement>
}) {
  const t = useT()
  const { elapsedSeconds, secondsLeft, fraction, lighter } = progress
  const estimate =
    secondsLeft === null ? t('routes.late') : t('routes.timeLeft', { time: asClock(secondsLeft) })
  return (
    <Sheet ref={sheetRef} className="gap-3 lg:justify-center">
      {/* Announced when it changes; the clock below is not, or it would talk every second. */}
      <div role="status">
        <h1 className="text-title">{t('routes.building')}</h1>
        <p className="text-body text-ink-muted">
          {lighter ? t('routes.lighter') : t('routes.patience')}
        </p>
      </div>
      <div
        role="progressbar"
        aria-label={t('routes.building')}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(fraction * 100)}
        aria-valuetext={estimate}
        className="h-1.5 overflow-hidden rounded-chip bg-surface"
      >
        <div
          style={{ width: `${fraction * 100}%` }}
          className="h-full rounded-chip bg-ink transition-[width] duration-1000 ease-linear"
        />
      </div>
      <div className="flex justify-between gap-3 text-footnote text-ink-muted">
        <span>{estimate}</span>
        <span className="tabular-nums">
          {t('routes.elapsed', { time: asClock(elapsedSeconds) })}
        </span>
      </div>
      <Button variant="quiet" onClick={onCancel} className="mt-3 h-[52px] w-full shrink-0">
        {t('common.cancel')}
      </Button>
    </Sheet>
  )
}

/** What showing a route's stops takes, on both sheets that do. */
interface StopProps {
  /** The city's places, for what is known about each stop. */
  pois: PoiSummary[]
  /** Places the traveller asked for, marked with a star. */
  must: PlaceRef[]
  timezone: string
  /** The stop whose details show. */
  openStop: string | null
  onStop: (id: string | null) => void
}

/** Places asked for that the solver could not fit. */
function LeftOut({ must, stops }: { must: PlaceRef[]; stops: Stop[] }) {
  const t = useT()
  const left = must.filter((place) => !stops.some((s) => s.id === place.id))
  if (left.length === 0) return null
  return (
    <p className="text-callout text-danger">
      {t('routes.leftOut', { names: left.map((p) => p.name).join(', ') })}
    </p>
  )
}

/** One route to choose: how much it shows, and how the day splits between sights and travel. */
/** Says that the day has no timetable of its own, in the traveller's language. */
function TimetableWarning({ route }: { route: Route }) {
  const t = useT()
  if (!route.timetableNotice) return null
  const { routedOn } = route.timetableNotice
  const date =
    routedOn &&
    new Intl.DateTimeFormat(t.lang, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    }).format(new Date(`${routedOn}T00:00:00Z`))
  return (
    <span className="block text-footnote font-semibold text-danger">
      {date ? t('routes.timetableBorrowed', { date }) : t('routes.timetableMissing')}
    </span>
  )
}

function RouteCard({
  route,
  name,
  index,
  timezone,
  selected,
  onSelect,
}: {
  route: Route
  name: string
  index: number
  timezone: string
  selected: boolean
  onSelect: () => void
}) {
  const t = useT()
  const color = routeColor(index)
  const sights = route.stops.reduce((sum, stop) => sum + stop.visitMinutes, 0)
  const travel = route.hops.reduce((sum, hop) => sum + hop.minutes, 0)
  const [first, second, ...more] = route.stops.map((s) => s.name)
  const distance = route.totals.meters > 0 && formatDistance(route.totals.meters, t.lang)
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      style={selected ? { borderColor: color } : undefined}
      className={cn(
        'flex w-full min-w-0 flex-col gap-2 rounded-card bg-bg p-3 text-left',
        selected ? 'border-2' : 'border border-hairline',
      )}
    >
      <span className="flex items-center gap-2.5">
        <RouteBadge letter={routeLetter(index)} color={color} />
        <span className="flex-1 text-headline">{name}</span>
      </span>
      <span className="flex items-baseline gap-2">
        <span className="text-title">{t('summary.stops', { count: route.stops.length })}</span>
        <span className="text-callout text-ink-muted">
          {formatClock(route.start.at, timezone)}–{formatClock(route.end.at, timezone)}
        </span>
      </span>
      <span aria-hidden className="flex h-2 gap-0.5 overflow-hidden rounded-chip">
        <span style={{ flexGrow: sights, background: color }} />
        <span style={{ flexGrow: travel, background: color }} className="opacity-25" />
      </span>
      <span className="flex justify-between gap-2 text-footnote text-ink-muted">
        <span>{t('routes.atSights', { time: formatMinutes(sights) })}</span>
        <span className="text-right">
          {t('routes.travel', { time: formatMinutes(travel) })}
          {distance && ` · ${distance}`}
        </span>
      </span>
      <span className="truncate text-callout text-ink-muted">
        {[first, second].filter(Boolean).join(', ')}
        {more.length > 0 && ` +${more.length}`}
      </span>
      <TimetableWarning route={route} />
    </button>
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
  pois,
  must,
  timezone,
  openStop,
  onStop,
  header,
}: {
  /** What stands above the routes: the tabs, and what the routes were made for. */
  header?: ReactNode
  routes: Route[]
  names: string[]
  cityName: string
  selected: number
  onSelect: (index: number) => void
  onOpen: () => void
  /** For measuring how much of the map the sheet covers. */
  sheetRef?: Ref<HTMLDivElement>
} & StopProps) {
  const t = useT()
  const desktop = useDesktop()
  const stops = routes[selected]?.stops ?? []
  const hops = routes[selected]?.hops ?? []
  const hopLine = (hop: Hop | undefined) =>
    hop && <HopLine hop={hop} color={routeColor(selected)} />
  const opened = stops.find((s) => s.id === openStop)
  const row = (stop: Stop) => (
    <StopRow
      stop={stop}
      poi={pois.find((p) => p.id === stop.id)}
      timezone={timezone}
      color={routeColor(selected)}
      must={must.some((p) => p.id === stop.id)}
      open={stop.id === openStop}
      onToggle={() => onStop(stop.id === openStop ? null : stop.id)}
    />
  )

  // A phone has no room for the list: a stop tapped on the map takes the routes' place.
  if (opened && !desktop) {
    return (
      <Sheet ref={sheetRef} className="max-h-[60dvh]">
        <div className="flex min-h-0 items-start gap-3 overflow-y-auto">
          <div className="min-w-0 flex-1">{row(opened)}</div>
          <IconButton icon="close" label={t('common.close')} onClick={() => onStop(null)} />
        </div>
      </Sheet>
    )
  }
  return (
    <Sheet ref={sheetRef}>
      {header}
      <h1 className="sr-only">
        {t('routes.heading', {
          count: routes.length,
          n: t.opt(`number.${routes.length}`) ?? routes.length,
          city: cityName,
        })}
      </h1>
      <ul className="-mx-4 flex shrink-0 snap-x gap-3 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
        {routes.map((route, i) => (
          <li
            key={`${route.start.at}-${route.stops.map((s) => s.id).join()}`}
            className="flex w-[85%] shrink-0 snap-center lg:w-auto"
          >
            <RouteCard
              route={route}
              name={names[i] ?? ''}
              index={i}
              timezone={timezone}
              selected={i === selected}
              onSelect={() => onSelect(i)}
            />
          </li>
        ))}
      </ul>
      <LeftOut must={must} stops={stops} />
      <Button className="shrink-0" onClick={onOpen}>
        {t('routes.view', { letter: routeLetter(selected) })}
      </Button>
      {desktop && (
        <ol className="mt-2">
          {stops.map((stop, i) => (
            <li key={stop.id}>
              {hopLine(hops[i])}
              <WaitLine stop={stop} color={routeColor(selected)} />
              {row(stop)}
            </li>
          ))}
          <li>{hopLine(hops[stops.length])}</li>
        </ol>
      )}
    </Sheet>
  )
}

/** What a hop is, in a few words: "6 min walk, 450 m", or "9 min by tram 4, 2.1 km". */
export function hopText(hop: Hop, t: T): string {
  const rides = hop.legs.filter((leg) => leg.mode === 'ride')
  const vehicle = (name: string | null) =>
    name && (t.opt(`vehicle.${name.toLowerCase().replaceAll(' ', '_')}`) ?? name.toLowerCase())
  const how =
    rides.length === 0
      ? t('hop.walk')
      : t('hop.by', {
          vehicle: rides
            .map((r) => [vehicle(r.vehicle), r.line].filter(Boolean).join(' '))
            .join(t('hop.then')),
        })
  const distance = hop.meters > 0 ? `, ${formatDistance(hop.meters, t.lang)}` : ''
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
  must,
  pois,
  openStop,
  onStop,
  saved,
  onSave,
}: {
  route: Route
  name: string
  index: number
  /** Where the day starts and ends: the traveller's own points, not places. */
  startName: string
  endName: string
  saved: boolean
  onSave: () => void
} & StopProps) {
  const t = useT()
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
            {routeSummary(route, t).split(' · ').slice(1).join(' · ')}
          </p>
        </div>
      </div>
      <TimetableWarning route={route} />
      <LeftOut must={must} stops={route.stops} />
      <ol className="flex-1 overflow-y-auto">
        <li>
          <Waypoint
            name={startName}
            time={clock(route.start.at)}
            text={t('timeline.leave', { time: clock(route.start.at) })}
            color={color}
          />
          {route.hops[0] && <HopLine hop={route.hops[0]} color={color} />}
        </li>
        {route.stops.map((stop, i) => (
          <li key={stop.id}>
            <WaitLine stop={stop} color={color} />
            <StopRow
              stop={stop}
              poi={pois.find((p) => p.id === stop.id)}
              timezone={timezone}
              color={color}
              must={must.some((p) => p.id === stop.id)}
              open={openStop === stop.id}
              onToggle={() => onStop(openStop === stop.id ? null : stop.id)}
            />
            {route.hops[i + 1] && <HopLine hop={route.hops[i + 1] as Hop} color={color} />}
          </li>
        ))}
        <li>
          <Waypoint
            end
            name={endName}
            time={clock(route.end.at)}
            text={t('timeline.back', { time: clock(route.end.at) })}
            color={color}
          />
        </li>
      </ol>
      <Button onClick={onSave} disabled={saved}>
        {saved ? t('routes.saved') : t('routes.save')}
      </Button>
    </Sheet>
  )
}

/** The day's own start or end: a ring or a flag, not a numbered stop, as there is nothing to visit. */
function Waypoint({
  name,
  text,
  time,
  color,
  end = false,
}: {
  name: string
  text: string
  time: string
  color: string
  end?: boolean
}) {
  return (
    <div className="flex min-h-tap gap-2">
      <span className="w-12 shrink-0 pt-0.5 text-callout font-semibold">{time}</span>
      <span className="flex w-8 shrink-0 justify-center">
        <span
          aria-hidden
          style={{ borderColor: color, background: end ? color : undefined }}
          className="grid size-7 place-items-center rounded-chip border-[3px] bg-bg text-on-route"
        >
          {end && <Icon name="flag" size={14} />}
        </span>
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-headline">{name}</div>
        <div className="text-callout text-ink-muted">{text}</div>
      </div>
    </div>
  )
}

/** A stretch of the rail: a line, thick when ridden and dotted when waiting, and what it is. */
function Rail({
  color,
  kind,
  children,
}: {
  color: string
  kind: 'walk' | 'ride' | 'wait'
  children: ReactNode
}) {
  return (
    <div className="flex min-h-9 gap-2">
      <span className="w-12 shrink-0" />
      <span className="flex w-8 shrink-0 justify-center">
        <span
          aria-hidden
          style={
            kind === 'wait'
              ? { borderLeft: `3px dotted ${color}` }
              : { background: color, width: kind === 'ride' ? 8 : 3 }
          }
        />
      </span>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 py-1 text-footnote text-ink-muted">
        {children}
      </div>
    </div>
  )
}

function HopLine({ hop, color }: { hop: Hop; color: string }) {
  const t = useT()
  const rides = hop.legs.filter((leg) => leg.mode === 'ride')
  return (
    <Rail color={color} kind={rides.length ? 'ride' : 'walk'}>
      {rides.map((ride) => (
        <span
          key={`${ride.vehicle}-${ride.line}-${ride.minutes}-${ride.meters}`}
          className="flex items-center gap-1 rounded-lg bg-ink px-2 py-0.5 font-bold text-on-ink"
        >
          <Icon name="tram" size={14} />
          {[ride.vehicle, ride.line].filter(Boolean).join(' ')}
        </span>
      ))}
      {rides.length === 0 && <Icon name="walker" size={16} />}
      <span>{hopText(hop, t)}</span>
    </Rail>
  )
}

/** The wait for a stop to open, drawn before it. */
function WaitLine({ stop, color }: { stop: Stop; color: string }) {
  const t = useT()
  if (!stop.waitMinutes) return null
  return (
    <Rail color={color} kind="wait">
      <Icon name="clock" size={16} />
      <span>{t('stop.wait', { time: formatMinutes(stop.waitMinutes) })}</span>
    </Rail>
  )
}
