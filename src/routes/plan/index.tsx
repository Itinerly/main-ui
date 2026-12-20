import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useSheet } from '@/app/sheet'
import { PlannerForm, usePlanner } from '@/features/planner'
import { useIsPhone } from '@/shared/lib/media'

function PlanPage() {
  const navigate = useNavigate()
  const clearPlan = usePlanner((s) => s.clearPlan)
  useEffect(clearPlan, [clearPlan])
  // On phones the form covers the map, and makes way for it to pick a point.
  const phone = useIsPhone()
  const { moveTo } = useSheet()
  return (
    <PlannerForm
      onNext={() => navigate({ to: '/plan/places' })}
      onPickOnMap={phone ? () => moveTo('peek') : undefined}
    />
  )
}

export const Route = createFileRoute('/plan/')({ component: PlanPage })
