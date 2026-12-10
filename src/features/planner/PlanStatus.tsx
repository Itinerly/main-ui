import { useEffect, useState } from 'react'
import { ApiError } from '@/api'
import { useArea } from '@/features/area'
import { formatDay } from '@/shared/lib/time'
import { Button } from '@/shared/ui/button'
import { Notice } from '@/shared/ui/notice'
import type { PlanSearch } from './search'

function Spinner() {
  return (
    <svg width="52" height="52" viewBox="0 0 52 52" aria-hidden className="animate-spin">
      <circle cx="26" cy="26" r="22" fill="none" strokeWidth="4" className="stroke-spinner-track" />
      <path
        d="M26 4a22 22 0 0 1 22 22"
        fill="none"
        strokeWidth="4"
        strokeLinecap="round"
        className="stroke-link"
      />
    </svg>
  )
}

/** `Tue 8 Dec · 10:00–18:00 · 3 routes`: what is being planned, in one line. */
export function planSummary(search: PlanSearch): string {
  const routes = search.count === 1 ? '1 route' : `${search.count} routes`
  return `${formatDay(search.date)} · ${search.from}–${search.to} · ${routes}`
}

/** The solver routes every hop through OTP, so planning can take a while. Say so. */
export function PlanLoading({ search, onCancel }: { search: PlanSearch; onCancel: () => void }) {
  const area = useArea()
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="flex flex-1 flex-col px-[22px] pt-2 pb-[22px]">
      <section className="mt-6 flex flex-col items-center gap-3.5 rounded-card border border-card-border bg-card px-7 pt-9 pb-[30px] text-center md:mt-24">
        <Spinner />
        <div role="status" className="flex flex-col items-center gap-3.5">
          <h1 className="mt-1.5 font-serif text-[32px] font-normal leading-[1.1]">
            Planning your day
          </h1>
          <p className="max-w-[290px] text-sm leading-[1.55] text-secondary-foreground">
            Comparing routes across {area.name}. This can take up to a minute.
          </p>
        </div>
        <span className="mt-1 rounded-badge bg-badge px-3.5 py-[7px] text-[13px] font-semibold text-link">
          {seconds}s elapsed
        </span>
      </section>
      <p className="mt-[18px] text-center text-[13px] text-label">{planSummary(search)}</p>
      <button
        type="button"
        onClick={onCancel}
        className="mt-auto self-center rounded-control px-[18px] py-3 text-sm font-medium text-secondary-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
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
    <Notice
      tone="error"
      title={api?.title ?? 'Planning failed'}
      action={
        <div className="flex gap-2">
          <Button size="sm" onClick={onRetry}>
            Try again
          </Button>
          <Button size="sm" variant="outline" onClick={onEdit}>
            Edit plan
          </Button>
        </div>
      }
    >
      {api?.isEngineDown ? (
        <p>Public transport routing is not available right now. Try again, or walk only.</p>
      ) : api?.status === 0 ? (
        <p>Check your connection and try again.</p>
      ) : (
        api?.detail && <p>{api.detail}</p>
      )}
      {fieldErrors.length > 0 && (
        <ul className="mt-1 list-disc pl-4">
          {fieldErrors.map(([field, message]) => (
            <li key={field}>
              <code>{field}</code>: {message}
            </li>
          ))}
        </ul>
      )}
      {!api && <p>{error.message}</p>}
    </Notice>
  )
}
