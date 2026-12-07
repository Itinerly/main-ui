import { formatMinutes } from '@/shared/lib/format'
import { Tabs, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import type { Alternative, Stop } from './model'
import { Stat } from './Stat'
import { StopTimeline } from './StopTimeline'
import { useRouteColor } from './useRouteColor'

/** Day switcher. Hidden for single-day plans, so the slot costs nothing until multi-day. */
function DayTabs({
  count,
  value,
  onChange,
}: {
  count: number
  value: number
  onChange: (day: number) => void
}) {
  if (count <= 1) return null
  return (
    <Tabs value={String(value)} onValueChange={(v) => onChange(Number(v))}>
      <TabsList>
        {Array.from({ length: count }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: days have no identity beyond their position
          <TabsTrigger key={i} value={String(i)}>
            Day {i + 1}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}

interface ItineraryDetailProps {
  alternative: Alternative
  dayIndex: number
  onDayChange: (day: number) => void
  onStopClick: (stop: Stop) => void
  timeZone: string
}

/** One alternative in full: totals, then the day stop by stop. */
export function ItineraryDetail({
  alternative,
  dayIndex,
  onDayChange,
  onStopClick,
  timeZone,
}: ItineraryDetailProps) {
  const color = useRouteColor(alternative)
  const day = alternative.days[dayIndex] ?? alternative.days[0]
  const { totals } = alternative

  return (
    <div className="flex flex-col gap-4" style={{ '--route': color } as React.CSSProperties}>
      <header className="flex items-center gap-2">
        <span className="size-3 rounded-full bg-(--route)" aria-hidden />
        <h2 className="text-lg">Option {alternative.number}</h2>
        <span className="ml-auto font-semibold text-(--route)">
          {Math.round(alternative.score)} pts
        </span>
      </header>

      <DayTabs count={alternative.days.length} value={dayIndex} onChange={onDayChange} />

      <dl className="grid grid-cols-3 gap-3 rounded-lg border bg-card p-3">
        <Stat label="Places" value={String(totals.places)} />
        <Stat label="Visiting" value={formatMinutes(totals.visitMinutes)} />
        <Stat label="Travel" value={formatMinutes(totals.travelMinutes)} />
        <Stat label="Walking" value={formatMinutes(totals.walkingMinutes)} />
        <Stat label="Transfers" value={String(totals.transfers)} />
        <Stat label="Waiting" value={formatMinutes(totals.waitMinutes)} />
      </dl>

      {day && <StopTimeline day={day} timeZone={timeZone} onStopClick={onStopClick} />}
    </div>
  )
}
