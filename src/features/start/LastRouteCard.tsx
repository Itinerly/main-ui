import { ChevronRight, Route } from 'lucide-react'
import { useAreas } from '@/features/area'
import { useRouteColor } from '@/features/itinerary'
import { type LastRoute, tripDates } from '@/features/planner'
import { formatMinutes } from '@/shared/lib/format'
import { formatDay, formatDayRange } from '@/shared/lib/time'

/** `Tue 8 Dec · 5h 30m · 6 places`. A trip has its dates instead of one day's length. */
function summary({ search, plan, alt }: LastRoute): string {
  const totals = plan.alternatives.find((a) => a.id === alt)?.totals
  const dates = tripDates(search)
  const [first, last] = [dates[0] as string, dates.at(-1) as string]
  return [
    dates.length > 1 ? formatDayRange(first, last) : formatDay(first),
    totals &&
      dates.length === 1 &&
      formatMinutes(totals.visitMinutes + totals.travelMinutes + totals.waitMinutes),
    totals && (totals.places === 1 ? '1 place' : `${totals.places} places`),
  ]
    .filter(Boolean)
    .join(' · ')
}

/** The route opened last, in its own colour, one click away. */
export function LastRouteCard({ route, onOpen }: { route: LastRoute; onOpen: () => void }) {
  const city = useAreas().find(({ slug }) => slug === route.search.area)
  // The colour goes by the route's number, which is what its id is made of.
  const color = useRouteColor({ number: Number(route.alt) })
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex cursor-pointer items-center gap-3 rounded-card border border-card-border bg-card px-3.5 py-2.5 text-left transition-colors hover:border-edge focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <span
        className="grid size-9 shrink-0 place-items-center rounded-full text-on-color"
        style={{ backgroundColor: color }}
      >
        <Route className="size-[18px]" strokeWidth={1.8} aria-hidden />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-[15px] font-semibold text-foreground">
          {city?.name}, {route.name}
        </span>
        <span className="text-[13px] text-muted-foreground">{summary(route)}</span>
      </span>
      <ChevronRight
        className="size-4 shrink-0 text-faint transition-colors group-hover:text-foreground"
        strokeWidth={1.8}
        aria-hidden
      />
    </button>
  )
}
