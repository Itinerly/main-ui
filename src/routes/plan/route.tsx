import { createFileRoute, Outlet, useRouterState } from '@tanstack/react-router'
import { useEffect, useRef } from 'react'
import { SidePanel } from '@/app/SidePanel'
import { usePlanner } from '@/features/planner'

/** Every /plan page sits in the side panel, and is remembered so the Plan tab returns to it. */
function PlanLayout() {
  const location = useRouterState({ select: (s) => s.location })
  const setLastHref = usePlanner((s) => s.setLastHref)

  // While leaving for another tab, this layout still renders once with the new address.
  // Only /plan addresses count.
  const lastPlanPath = useRef(location.pathname)
  const onPlan = location.pathname.startsWith('/plan')
  if (onPlan) lastPlanPath.current = location.pathname

  useEffect(() => {
    if (onPlan) setLastHref(location.href)
  }, [onPlan, location.href, setLastHref])

  return (
    <SidePanel scrollKey={lastPlanPath.current}>
      <Outlet />
    </SidePanel>
  )
}

export const Route = createFileRoute('/plan')({ component: PlanLayout })
