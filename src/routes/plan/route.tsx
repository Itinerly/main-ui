import { createFileRoute, Outlet, useRouterState } from '@tanstack/react-router'
import { useEffect } from 'react'
import { usePlanner } from '@/features/planner'

/** Every /plan page is remembered, so the Plan tab returns to it. */
function PlanLayout() {
  const location = useRouterState({ select: (s) => s.location })
  const setLastHref = usePlanner((s) => s.setLastHref)

  // While leaving for another tab, this layout still renders once with the new address.
  // Only /plan addresses count.
  const onPlan = location.pathname.startsWith('/plan')
  useEffect(() => {
    if (onPlan) setLastHref(location.href)
  }, [onPlan, location.href, setLastHref])

  return <Outlet />
}

export const Route = createFileRoute('/plan')({ component: PlanLayout })
