import type { MouseEvent } from 'react'
import { formatMinutes } from '@/shared/lib/format'
import { formatDay } from '@/shared/lib/time'
import { cn } from '@/shared/lib/utils'
import { type Alternative, type Day, daysSummary, onDay } from './model'
import { RouteBadge } from './RouteBadge'
import { Stat } from './Stat'
import { useRouteColor } from './useRouteColor'

const MAX_LISTED = 6
/** Fewer when every day of a trip has its own list. */
const MAX_LISTED_PER_DAY = 4

const placesOf = (day: Day) => day.stops.filter((s) => s.kind === 'place')

/** One day's places, in order and numbered as on the map. */
function PlaceList({ day }: { day: Day }) {
  const places = placesOf(day)
  if (places.length === 0) return <NoPlaces />
  return (
    <ol className="flex flex-col gap-1">
      {places.slice(0, MAX_LISTED).map((stop) => (
        <li
          key={`${stop.id}-${stop.number}`}
          className="flex gap-2.5 text-sm leading-[1.4] text-foreground/85"
        >
          <span className="w-3.5 shrink-0 text-right text-faint">{stop.number}</span>
          <span className="min-w-0">{stop.name}</span>
        </li>
      ))}
      {places.length > MAX_LISTED && (
        <li className="pl-6 text-sm text-faint">and {places.length - MAX_LISTED} more</li>
      )}
    </ol>
  )
}

/** Every day's places, a day per row. */
function DayRows({ days, dates }: { days: Day[]; dates: string[] }) {
  return (
    <ol className="flex flex-col gap-1.5">
      {days.map((day, i) => {
        const places = placesOf(day)
        const more = places.length - MAX_LISTED_PER_DAY
        return (
          <li key={dates[i]} className="flex gap-3 text-sm leading-[1.4]">
            <span className="w-13 shrink-0 whitespace-nowrap text-faint">
              {formatDay(dates[i] ?? '')
                .split(' ')
                .slice(0, 2)
                .join(' ')}
            </span>
            <span className="min-w-0 text-foreground/85">
              {places.length === 0 ? (
                <NoPlaces />
              ) : (
                places
                  .slice(0, MAX_LISTED_PER_DAY)
                  .map((stop) => stop.name)
                  .join(' · ')
              )}
              {more > 0 && <span className="text-faint"> and {more} more</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function NoPlaces() {
  return <span className="text-sm text-faint">No places fit this day</span>
}

interface AlternativeCardProps {
  alternative: Alternative
  /** What sets it apart, from `routeNames`. */
  name: string
  /** From `routeLetter`. */
  letter: string
  /** The date of each day, in order. */
  dates: string[]
  /** The day to describe, or null for the whole trip. */
  day: number | null
  href: string
  /** Whether it is the route being looked at, which is the one lit up on the map. */
  inView: boolean
  onView: (id: string) => void
  onOpen: (id: string) => void
}

/**
 * One alternative in the list: the whole trip, or its part on one day; on phones only its name and
 * size, as the map above shows the rest. A click brings it into view, and
 * once it is, opens it, so a double click does both.
 */
export function AlternativeCard({
  alternative,
  name,
  letter,
  dates,
  day,
  href,
  inView,
  onView,
  onOpen,
}: AlternativeCardProps) {
  const { id } = alternative
  const shown = onDay(alternative, day)
  const { days, score, totals } = shown
  const [only] = days
  const color = useRouteColor(alternative)

  const open = (event: MouseEvent) => {
    // Let modified clicks open a new tab as links normally do.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
    event.preventDefault()
    // The keyboard brings it into view by reaching it. Its click, and a screen reader's, has no
    // press (`detail` is 0).
    if (inView || event.detail === 0) onOpen(id)
    else onView(id)
  }

  return (
    <a
      data-item={id}
      href={href}
      onClick={open}
      onFocus={({ target }) => target.matches(':focus-visible') && onView(id)}
      aria-current={inView || undefined}
      style={{ '--route': color } as React.CSSProperties}
      className={cn(
        'flex flex-col gap-2.5 rounded-card border bg-card px-3 py-2.5 text-foreground transition-colors md:px-3.5 md:py-3',
        'outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--route)',
        inView
          ? 'border-(--route) max-md:shadow-[inset_0_0_0_1px_var(--route)]'
          : 'border-card-border hover:border-edge',
      )}
    >
      <header className="flex items-center gap-3 md:gap-2.5">
        <RouteBadge letter={letter} />
        <div className="flex min-w-0 flex-col gap-0.5">
          <h3 className="text-base leading-tight font-semibold text-foreground md:text-[17px]">
            {name}
          </h3>
          <p className="text-[13px] text-muted-foreground md:hidden">{daysSummary(shown)}</p>
        </div>
        <span className="ml-auto max-md:hidden shrink-0 rounded-badge bg-badge px-2 py-1 text-[13px] font-semibold text-link">
          Score {Math.round(score)}
        </span>
      </header>

      <div className="max-md:hidden">
        {days.length > 1 ? <DayRows days={days} dates={dates} /> : only && <PlaceList day={only} />}
      </div>

      <dl className="grid max-md:hidden grid-cols-[0.7fr_1.2fr_1fr_1fr] gap-2 border-t border-divider pt-2.5">
        <Stat label="Places" value={String(totals.places)} />
        <Stat label="Visiting" value={formatMinutes(totals.visitMinutes)} />
        <Stat label="Travel" value={formatMinutes(totals.travelMinutes)} />
        <Stat label="Walking" value={formatMinutes(totals.walkingMinutes)} />
      </dl>
    </a>
  )
}
