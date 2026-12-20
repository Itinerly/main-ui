import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { type LastRoute, useLastRoute, usePlanner, useRestorePlan } from '@/features/planner'
import { StartScreen } from '@/features/start'

/** Where the app opens. It fills the sidebar without the usual header (see app/SidePanel). */
function StartPage() {
  const navigate = useNavigate()
  const lastRoute = useLastRoute()
  const restorePlan = useRestorePlan()
  const resetDraft = usePlanner((s) => s.resetDraft)

  const openLast = (route: LastRoute) => {
    restorePlan(route)
    navigate({ to: '/plan/results/$alt', params: { alt: route.alt }, search: route.search })
  }
  const plan = () => {
    // "A new trip" starts from a clean form, not from the last one's settings.
    if (lastRoute) resetDraft()
    navigate({ to: '/city' })
  }
  return <StartScreen lastRoute={lastRoute} onOpenLast={openLast} onPlan={plan} />
}

export const Route = createFileRoute('/')({ component: StartPage })
