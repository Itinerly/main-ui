import { ApiError } from '@/api'
import { Button, IconButton } from '@/shared/ui/button'
import { Alert } from '@/shared/ui/notice'

/** The backend could not plan: what happened, and what to do next. */
export function PlanError({
  error,
  onRetry,
  onBack,
}: {
  error: unknown
  onRetry: () => void
  onBack: () => void
}) {
  const api = error instanceof ApiError ? error : null
  const title = api?.title ?? 'Something went wrong'
  const detail =
    api?.status === 404
      ? 'Itinerly cannot plan in this city yet. Pick another one.'
      : api?.isEngineDown
        ? 'The route planner is not answering. Try again in a minute.'
        : api?.status === 403
          ? (api.detail ?? 'Reload the page and try again.')
          : api?.status === 429
            ? 'Too many requests from this device. Wait a minute and try again.'
            : (api?.detail ?? 'Try again.')
  return (
    <div className="flex h-full flex-col gap-6 px-4 pt-safe pb-safe">
      <IconButton icon="back" label="Back" onClick={onBack} />
      <Alert title={title}>{detail}</Alert>
      <div className="mt-auto">
        <Button onClick={onRetry}>Try again</Button>
      </div>
    </div>
  )
}
