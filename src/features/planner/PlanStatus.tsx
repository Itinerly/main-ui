import { Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ApiError } from '@/api'
import { Button } from '@/shared/ui/button'
import { Notice } from '@/shared/ui/notice'

/** The solver routes every hop through OTP, so planning can take a while. Say so. */
export function PlanLoading() {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(timer)
  }, [])
  return (
    <div className="flex items-start gap-3 rounded-lg border bg-card p-4" role="status">
      <Loader2 className="mt-0.5 size-4 animate-spin text-primary" aria-hidden />
      <div className="flex flex-col gap-1">
        <p className="font-medium text-heading">Planning your day… {seconds}s</p>
        <p className="text-muted-foreground">
          Every route is checked against real walking paths and timetables. This can take up to a
          minute.
        </p>
      </div>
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
