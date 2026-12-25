import { Link } from '@tanstack/react-router'
import { Alert } from '@/shared/ui/notice'
import { Page } from '@/shared/ui/page'

/** A link that leads nowhere. */
export function DeadEnd() {
  return (
    <Page>
      <Alert title="There is nothing at this address">The link may be old, or mistyped.</Alert>
      <Link
        to="/"
        className="mt-auto grid h-[52px] place-items-center rounded-chip bg-ink text-headline text-on-ink"
      >
        Back to start
      </Link>
    </Page>
  )
}
