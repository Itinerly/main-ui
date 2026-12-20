import { Notice } from '@/shared/ui/notice'

/** Said where the city's places should be, when they did not load. */
export function PlacesError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <Notice
      tone="error"
      title="Could not load places"
      action={
        <button
          type="button"
          className="font-medium text-link hover:text-foreground"
          onClick={onRetry}
        >
          Try again
        </button>
      }
    >
      {error.message}
    </Notice>
  )
}
