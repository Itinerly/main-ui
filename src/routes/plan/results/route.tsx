import { createFileRoute, Link, Outlet } from '@tanstack/react-router'
import { useEffect } from 'react'
import { planSearchSchema, planSettings, usePlanner } from '@/features/planner'
import { Notice } from '@/shared/ui/notice'

/**
 * The plan's settings live in this route's URL. Child pages (the list, one route) read them
 * from here, and the map draws whatever plan was shown last.
 */
function ResultsLayout() {
  // The address also carries the child pages' own settings (sort, day, place). Only the plan's
  // matter: sorting the list must not swap the plan on the map for one that is not solved.
  const search = Route.useSearch({ select: planSettings })
  const showPlan = usePlanner((s) => s.showPlan)
  useEffect(() => showPlan(search), [search, showPlan])
  return <Outlet />
}

function BadLink() {
  return (
    <div className="px-[22px] pt-1.5">
      <Notice
        tone="warning"
        title="This plan link is incomplete"
        action={
          <Link to="/plan" className="font-medium text-link hover:text-foreground">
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
