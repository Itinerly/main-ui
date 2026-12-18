import { type CSSProperties, type ReactNode, useLayoutEffect, useRef } from 'react'
import { routeTextColor } from '@/shared/lib/colors'
import { counted, formatMinutes } from '@/shared/lib/format'
import { useTheme } from '@/shared/lib/theme'
import { formatClock, formatDay } from '@/shared/lib/time'
import { DaySwitch } from '@/shared/ui/day-switch'
import { useStopInView } from './inView'
import { type Alternative, daysSummary, onDay, type Stop } from './model'
import { RouteBadge } from './RouteBadge'
import { SkippedNotice } from './SkippedPlaces'
import { StopTimeline } from './StopTimeline'
import { dayColors, useRouteColor } from './useRouteColor'

interface ItineraryDetailProps {
  alternative: Alternative
  /** What sets it apart, from `routeNames`. */
  name: string
  /** From `routeLetter`. */
  letter: string
  /** The date of each day, in order. */
  dates: string[]
  /** The day to show. */
  day: number
  onDayChange: (day: number) => void
  /** The place whose card is open on the map. */
  selectedStopId: string | null
  onStopClick: (stop: Stop) => void
  /** Read on past the place whose card is open, which is then no longer the one in view. */
  onReadOn: () => void
  /** What to show at the end of a place's row, such as that it was picked as a must. */
  stopMark?: (stop: Stop) => ReactNode
  timeZone: string
  /** The way back, shown at the start of the title row. */
  back: ReactNode
}

/** One alternative in full, a day at a time: stop by stop, and how you get between them. */
export function ItineraryDetail({
  alternative,
  name,
  letter,
  dates,
  day,
  onDayChange,
  selectedStopId,
  onStopClick,
  onReadOn,
  stopMark,
  timeZone,
  back,
}: ItineraryDetailProps) {
  const root = useRef<HTMLDivElement>(null)
  const theme = useTheme()
  const routeColor = useRouteColor(alternative)
  const textColor = routeTextColor(alternative.number - 1, theme)
  const colors = dayColors(alternative, day, theme)
  const isTrip = alternative.days.length > 1
  const solved = alternative.days[day]
  const label = formatDay(dates[day] ?? '')
  const [first, last] = [solved?.stops[0], solved?.stops.at(-1)]
  const hours =
    first && last
      ? `${formatClock(first.departure, timeZone)}–${formatClock(last.arrival, timeZone)}`
      : null

  // Another day is another page to read: from its top, not from where the last one was left. Unless
  // it opened for a place clicked on the map, which the timeline scrolls to.
  const shownDay = useRef(day)
  useLayoutEffect(() => {
    if (shownDay.current === day) return
    shownDay.current = day
    if (!selectedStopId && !useStopInView.getState().key) {
      root.current?.scrollIntoView({ block: 'start' })
    }
  }, [day, selectedStopId])

  return (
    <div ref={root} className="flex flex-1 flex-col">
      <header
        data-sheet-grip
        className="sticky top-0 z-10 -mx-4 flex flex-col gap-2 bg-panel px-4 pb-2.5 max-md:touch-none max-md:select-none md:pt-1"
      >
        <div
          className="flex items-center gap-3 max-md:rounded-card max-md:bg-card max-md:px-3 max-md:py-2 md:justify-between md:gap-3.5"
          style={{ '--route': routeColor, '--route-text': textColor } as CSSProperties}
        >
          {back}
          <RouteBadge letter={letter} className="md:hidden" />
          <div className="flex min-w-0 flex-col gap-0.5">
            <h1 className="text-lg leading-tight font-semibold md:text-right md:text-base md:text-(--route-text)">
              {name}
            </h1>
            <p className="text-[13px] text-muted-foreground md:hidden">
              {hours} · {daysSummary(onDay(alternative, day))}
            </p>
          </div>
        </div>
        <DaySwitch
          dates={dates}
          value={day}
          onChange={(next) => next !== null && onDayChange(next)}
          colors={colors}
          allDays={false}
        />
      </header>

      {solved && (
        <section
          aria-label={label}
          className="flex flex-col gap-2.5"
          style={{ '--route': routeColor, '--route-text': textColor } as CSSProperties}
        >
          <SkippedNotice skipped={alternative.skipped} />
          {isTrip && (
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-serif text-[24px] leading-none font-normal text-(--route-text)">
                {label}
              </h2>
              <span className="text-[13px] text-muted-foreground">
                {counted(solved.totals.places, 'place')}
                {solved.totals.places > 0 &&
                  ` · ${formatMinutes(solved.totals.visitMinutes)} visiting`}
              </span>
            </div>
          )}
          {solved.totals.places > 0 ? (
            <StopTimeline
              day={solved}
              timeZone={timeZone}
              selectedId={selectedStopId}
              onStopClick={onStopClick}
              onReadOn={onReadOn}
              stopMark={stopMark}
            />
          ) : (
            // Its only hop is from the start to the end, usually the same point: nothing to route.
            <p className="text-sm text-faint">No places fit this day</p>
          )}
        </section>
      )}
    </div>
  )
}
