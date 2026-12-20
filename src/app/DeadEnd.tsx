import { Link } from '@tanstack/react-router'
import { buttonClass } from '@/shared/ui/button'
import { ErrorCard } from '@/shared/ui/status-card'

/** The page for a link that leads nowhere: why, and the way to plan a trip instead. */
export function DeadEnd({ title, children }: { title: string; children: string }) {
  return (
    <div className="px-4 pt-1">
      <ErrorCard
        className="mt-6 md:mt-24"
        title={title}
        actions={
          <Link to="/plan" className={buttonClass()}>
            Plan a trip
          </Link>
        }
      >
        {children}
      </ErrorCard>
    </div>
  )
}
