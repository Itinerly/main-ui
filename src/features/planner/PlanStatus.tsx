import { useEffect, useState } from 'react'
import { ApiError } from '@/api'
import { useArea } from '@/features/area'
import { formatDay, formatDayRange } from '@/shared/lib/time'
import { Button } from '@/shared/ui/button'
import { RouteLoader } from '@/shared/ui/route-art'
import { ErrorCard, StatusCard } from '@/shared/ui/status-card'
import { differs, tripDates } from './days'
import type { DaySettings, PlanSearch } from './search'

/** `Tue 8 Dec · 10:00–18:00 · 3 routes`: what is being planned, in one line. A trip has both its ends. */
export function planSummary(search: PlanSearch): string {
  const routes = search.count === 1 ? '1 route' : `${search.count} routes`
  const { days } = search
  const { from, to } = days[0] as DaySettings
  const lastDate = tripDates(search).at(-1) as string
  const when = days.length > 1 ? formatDayRange(search.date, lastDate) : formatDay(search.date)
  const hours = differs(days, 'from') || differs(days, 'to') ? null : `${from}–${to}`
  return [when, hours, routes].filter(Boolean).join(' · ')
}

/** The solver routes every hop through OTP, so planning can take a while. Say so. */
export function PlanLoading({ search, onCancel }: { search: PlanSearch; onCancel: () => void }) {
  const area = useArea()
  const days = search.days.length
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="flex flex-1 flex-col px-4 pb-safe md:pt-1">
      <StatusCard
        art={<RouteLoader />}
        title={days > 1 ? `Planning your ${days} days` : 'Planning your day'}
        className="max-md:border-transparent max-md:bg-transparent max-md:p-0 max-md:pt-1 max-md:pb-3 md:mt-24"
        footer={
          <span className="mt-1 rounded-badge bg-badge px-3.5 py-[7px] text-[13px] font-semibold text-link">
            {seconds}s elapsed
          </span>
        }
      >
        Comparing routes across {area.name}.{' '}
        {days > 1 ? 'Several days take longer than one.' : 'This can take up to a minute.'}
      </StatusCard>
      <p className="mt-[18px] text-center max-md:hidden text-[13px] text-label">
        {planSummary(search)}
      </p>
      <button
        type="button"
        onClick={onCancel}
        className="mt-auto rounded-control px-[18px] py-3 text-sm font-medium text-secondary-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring max-md:bg-control max-md:text-foreground md:self-center"
      >
        Cancel
      </button>
    </div>
  )
}

interface PlanErrorProps {
  error: Error
  onRetry: () => void
  onEdit: () => void
}

/** Why planning failed, in words, with the two ways forward. */
export function PlanError({ error, onRetry, onEdit }: PlanErrorProps) {
  const api = error instanceof ApiError ? error : null
  const fieldErrors = Object.entries(api?.fieldErrors ?? {})
  return (
    <ErrorCard
      title={api?.isEngineDown ? "Can't plan routes right now" : (api?.title ?? 'Planning failed')}
      actions={
        <>
          <Button variant="outline" onClick={onEdit}>
            Edit plan
          </Button>
          <Button onClick={onRetry}>Try again</Button>
        </>
      }
    >
      {api?.isEngineDown ? (
        <p>Public transport routing is not available. Try again, or walk only.</p>
      ) : api?.status === 0 ? (
        <p>Check your connection and try again.</p>
      ) : (
        api?.detail && <p>{api.detail}</p>
      )}
      {fieldErrors.length > 0 && (
        <ul className="flex flex-col gap-1">
          {fieldErrors.map(([field, message]) => (
            <li key={field}>
              <code>{field}</code>: {message}
            </li>
          ))}
        </ul>
      )}
      {!api && <p>{error.message}</p>}
    </ErrorCard>
  )
}
