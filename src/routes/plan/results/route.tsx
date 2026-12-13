import { createFileRoute, Link, Outlet, useNavigate } from '@tanstack/react-router'
import { useArea } from '@/features/area'
import { type PlanSearch, planSearchSchema, ReplanBar, switchArea } from '@/features/planner'
import { Button } from '@/shared/ui/button'
import { ErrorCard } from '@/shared/ui/status-card'

/**
 * The plan's settings live in this route's URL. Child pages (the list, one route) read them
 * from here, and put the plan on the map.
 */
function ResultsLayout() {
  const navigate = useNavigate()
  const city = Route.useSearch({ select: (s) => s.area })
  // A city the server does not have: `useArea` stands in another, which this plan does not fit.
  if (useArea().slug !== city) {
    return (
      <BrokenLink title="This city is not available">
        The plan is for a city Itinerly cannot plan in right now.
      </BrokenLink>
    )
  }
  return (
    <>
      <Outlet />
      <ReplanBar onReplan={(next) => navigate({ to: '/plan/results', search: next })} />
    </>
  )
}

function BrokenLink({ title, children }: { title: string; children: string }) {
  return (
    <div className="px-4 pt-1">
      <ErrorCard
        className="mt-6 md:mt-24"
        title={title}
        actions={
          <Button asChild>
            <Link to="/plan">Start a new plan</Link>
          </Button>
        }
      >
        {children}
      </ErrorCard>
    </div>
  )
}

function BadLink() {
  return (
    <BrokenLink title="This plan link is incomplete">
      Some of its settings are missing or not valid.
    </BrokenLink>
  )
}

export const Route = createFileRoute('/plan/results')({
  // A function, so links in the app are typed by what the schema returns, not what it accepts.
  validateSearch: (raw: Record<string, unknown>): PlanSearch => planSearchSchema.parse(raw),
  // A plan opens in its own city, whichever was picked before. Not when a link is only hovered.
  beforeLoad: ({ search, preload }) => {
    if (!preload) switchArea(search.area)
  },
  component: ResultsLayout,
  errorComponent: BadLink,
})
