import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { PlannerForm } from '@/features/planner'

function PlanPage() {
  const navigate = useNavigate()
  return <PlannerForm onSubmit={(search) => navigate({ to: '/plan/results', search })} />
}

export const Route = createFileRoute('/plan/')({ component: PlanPage })
