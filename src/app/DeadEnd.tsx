import { Link } from '@tanstack/react-router'
import { Alert } from '@/shared/ui/notice'

/** A link that leads nowhere. */
export function DeadEnd() {
  return (
    <div className="flex h-full flex-col gap-6 px-4 pt-safe pb-safe">
      <Alert title="There is nothing at this address">The link may be old, or mistyped.</Alert>
      <Link
        to="/"
        className="mt-auto grid h-[52px] place-items-center rounded-chip bg-ink text-headline text-on-ink"
      >
        Back to start
      </Link>
    </div>
  )
}
