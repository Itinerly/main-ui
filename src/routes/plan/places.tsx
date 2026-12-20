import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { PlacesStep, usePlanner } from '@/features/planner'

/** The step after the form. An address of its own, so the browser's back button returns to it. */
function PlacesPage() {
  const navigate = useNavigate()
  const clearPlan = usePlanner((s) => s.clearPlan)
  useEffect(clearPlan, [clearPlan])
  return (
    <PlacesStep
      onBack={() => navigate({ to: '/plan' })}
      onPlan={(search) => navigate({ to: '/plan/results', search })}
    />
  )
}

export const Route = createFileRoute('/plan/places')({ component: PlacesPage })
