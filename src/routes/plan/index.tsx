import { createFileRoute, Navigate } from '@tanstack/react-router'
import { cityBySlug } from '@/features/city'
import { Preferences, usePlanner } from '@/features/planner'

export const Route = createFileRoute('/plan/')({ component: PlanPage })

function PlanPage() {
  const citySlug = usePlanner((s) => s.draft.citySlug)
  const city = cityBySlug(citySlug)
  // A refresh in a new tab, or an old link: there is no city to plan in yet.
  if (!city) return <Navigate to="/city" replace />
  return <Preferences city={city} />
}
