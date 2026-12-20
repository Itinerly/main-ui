import { formatDay } from '@/shared/lib/time'
import { cn } from '@/shared/lib/utils'

interface DaySwitchProps {
  /** The date of each day of the trip, in order. */
  dates: string[]
  /** The chosen day's index, or null for all of them. */
  value: number | null
  onChange: (day: number | null) => void
  /** A colour per day, shown as a dot, where the map and the page shade the days. */
  colors?: string[]
  /** Offer all days together too. Off where one day is always open. */
  allDays?: boolean
}

/** "All days | Fri 11 | Sat 12": which day of a trip a page is about. Hidden for a single day. */
export function DaySwitch({ dates, value, onChange, colors, allDays = true }: DaySwitchProps) {
  if (dates.length <= 1) return null
  const option = (on: boolean) =>
    cn(
      'grid h-10 min-w-0 place-items-center content-center rounded-segment px-1 text-[13px] leading-[1.25] transition-colors',
      'focus-visible:outline-2 focus-visible:outline-ring',
      on
        ? 'bg-primary font-medium text-primary-foreground'
        : 'text-secondary-foreground hover:text-foreground',
    )
  return (
    <fieldset
      aria-label="Days"
      className="grid min-w-0 auto-cols-fr grid-flow-col gap-[3px] rounded-control bg-sunken p-[3px]"
    >
      {allDays && (
        <button
          type="button"
          aria-pressed={value === null}
          onClick={() => onChange(null)}
          className={option(value === null)}
        >
          All days
        </button>
      )}
      {dates.map((date, i) => {
        const [weekday, dayOfMonth] = formatDay(date).split(' ')
        return (
          <button
            key={date}
            type="button"
            aria-label={formatDay(date)}
            aria-pressed={value === i}
            onClick={() => onChange(i)}
            className={option(value === i)}
          >
            <span className="flex items-center gap-1.5">
              {colors && (
                <span className="size-[7px] rounded-full" style={{ background: colors[i] }} />
              )}
              {weekday}
            </span>
            <span>{dayOfMonth}</span>
          </button>
        )
      })}
    </fieldset>
  )
}
