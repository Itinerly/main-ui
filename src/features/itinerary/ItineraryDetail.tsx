import type { ReactNode } from 'react'
import { Tabs, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import type { Alternative, Stop } from './model'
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
  /** The place whose card is open on the map. */
  selectedStopId: string | null
  onStopClick: (stop: Stop) => void
  onStopHover: (stop: Stop | null) => void
  timeZone: string
  /** The way back, shown at the start of the title row. */
  back: ReactNode
}

/** One alternative in full: the day stop by stop, and how you get between them. */
export function ItineraryDetail({
  alternative,
  dayIndex,
  onDayChange,
  selectedStopId,
  onStopClick,
  onStopHover,
  timeZone,
  back,
}: ItineraryDetailProps) {
  const color = useRouteColor(alternative)
  const day = alternative.days[dayIndex] ?? alternative.days[0]

  return (
    <div className="flex flex-col gap-4" style={{ '--route': color } as React.CSSProperties}>
      <div className="flex items-center justify-between gap-3.5">
        {back}
        <h1 className="text-base leading-none font-semibold text-(--route)">
          Route {alternative.number}
        </h1>
      </div>

      <DayTabs count={alternative.days.length} value={dayIndex} onChange={onDayChange} />

      {day && (
        <StopTimeline
          day={day}
          timeZone={timeZone}
          selectedId={selectedStopId}
          onStopClick={onStopClick}
          onStopHover={onStopHover}
        />
      )}
    </div>
  )
}
