import type { ComponentProps, Ref } from 'react'
import type { PoiSummary } from '@/api'
import type { PlaceRef } from '@/features/places'
import { type T, useT } from '@/shared/i18n'
import { routeColor } from '@/shared/lib/colors'
import { formatDistance, formatMinutes } from '@/shared/lib/format'
import { useDesktop } from '@/shared/lib/layout'
import { formatClock } from '@/shared/lib/time'
import { cn } from '@/shared/lib/utils'
import { Button, IconButton } from '@/shared/ui/button'
import { Icon, type IconName } from '@/shared/ui/icon'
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

/** `'1:05'`: how long something has taken. */
const formatElapsed = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

/** Routes are being built: how long it has taken, and how long it still should. */
export function GeneratingSheet({
  elapsedSeconds,
  secondsLeft,
  late,
  lighter,
  fraction,
  onCancel,
  sheetRef,
}: {
  elapsedSeconds: number
  /** Null when there is nothing to estimate it from. */
  secondsLeft: number | null
  /** It takes longer than it was expected to. */
  late: boolean
  /** A second try, with fewer places, after the first ran out of time. */
  lighter: boolean
  /** How full the bar is, 0 to 1. */
  fraction: number
  onCancel: () => void
  sheetRef?: Ref<HTMLDivElement>
}) {
  const t = useT()
  const estimate = late
    ? t('routes.late')
    : secondsLeft === null
      ? t('routes.usualTime')
      : t('routes.timeLeft', { seconds: secondsLeft })
  return (
    <Sheet ref={sheetRef} className="gap-3 lg:justify-center">
      {/* Announced when it changes; the clock below is not, or it would talk every second. */}
      <div role="status">
        <div className="text-headline">{t('routes.building')}</div>
        <p className="text-callout text-ink-muted">
          {lighter ? t('routes.lighter') : t('routes.checking')}
        </p>
      </div>
      <div
        role="progressbar"
        aria-label={t('routes.building')}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(fraction * 100)}
        aria-valuetext={estimate}
        className="h-1.5 overflow-hidden rounded-chip bg-hairline"
      >
        <div
          style={{ width: `${fraction * 100}%` }}
          className="h-full rounded-chip bg-route-a transition-[width] duration-1000 ease-linear"
        />
      </div>
      <div className="flex justify-between gap-3 text-footnote text-ink-muted">
        <span>{estimate}</span>
        <span className="tabular-nums">{formatElapsed(elapsedSeconds)}</span>
      </div>
      <Button variant="quiet" onClick={onCancel} className="w-full">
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
}: {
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
      <h1 className="text-title">
        {t('routes.heading', {
          count: routes.length,
          n: t.opt(`number.${routes.length}`) ?? routes.length,
          city: cityName,
        })}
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
              'flex min-h-16 shrink-0 items-center gap-3 rounded-card bg-bg p-3 text-left',
              on ? 'border-2' : 'border border-hairline',
            )}
          >
            <RouteBadge letter={routeLetter(i)} color={routeColor(i)} />
            <span className="flex-1">
              <span className="block text-headline">{names[i]}</span>
              <span className="block text-callout text-ink-muted">{routeSummary(route, t)}</span>
              {on && !desktop && (
                <span className="line-clamp-2 text-footnote text-ink-muted">
                  {route.stops.map((s) => s.name).join(' → ')}
                </span>
              )}
            </span>
          </button>
        )
      })}
      <LeftOut must={must} stops={stops} />
      <Button className="shrink-0" onClick={onOpen}>
        {t('routes.view', { letter: routeLetter(selected) })}
      </Button>
      {desktop && (
        <ol className="mt-2">
          {stops.map((stop, i) => (
            <li key={stop.id}>
              {hopLine(hops[i])}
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
      <LeftOut must={must} stops={route.stops} />
      <ol className="flex-1 overflow-y-auto">
        <li>
          <Waypoint
            name={startName}
            text={t('timeline.leave', { time: clock(route.start.at) })}
            color={color}
            icon="pin"
          />
          {route.hops[0] && <HopLine hop={route.hops[0]} color={color} />}
        </li>
        {route.stops.map((stop, i) => (
          <li key={stop.id}>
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
            name={endName}
            text={t('timeline.back', { time: clock(route.end.at) })}
            color={color}
            icon="pin"
          />
        </li>
      </ol>
      <Button onClick={onSave} disabled={saved}>
        {saved ? t('routes.saved') : t('routes.save')}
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
  const t = useT()
  return (
    <div className="ml-[11px] border-l-2 py-1 pl-6" style={{ borderColor: color }}>
      <span className="text-footnote text-ink-muted">{hopText(hop, t)}</span>
    </div>
  )
}
