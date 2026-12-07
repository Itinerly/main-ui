import { createFileRoute, Link, Outlet } from '@tanstack/react-router'
import { useEffect } from 'react'
import { planSearchSchema, usePlanner } from '@/features/planner'
import { Notice } from '@/shared/ui/notice'

/**
 * The plan's settings live in this route's URL. Child pages (the list, one route) read them
 * from here, and the map draws whatever plan was shown last.
 */
function ResultsLayout() {
  const search = Route.useSearch()
  const showPlan = usePlanner((s) => s.showPlan)
  useEffect(() => showPlan(search), [search, showPlan])
  return <Outlet />
}

function BadLink() {
  return (
    <div className="p-5">
      <Notice
        tone="warning"
        title="This plan link is incomplete"
        action={
          <Link to="/plan" className="font-medium text-primary hover:underline">
            Start a new plan
          </Link>
        }
      >
        Some of its settings are missing or not valid.
      </Notice>
    </div>
  )
}

export const Route = createFileRoute('/plan/results')({
  validateSearch: planSearchSchema,
  component: ResultsLayout,
  errorComponent: BadLink,
})
