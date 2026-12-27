import { createFileRoute, Navigate, useNavigate } from '@tanstack/react-router'
import { Explore } from '@/features/area'
import { cityBySlug } from '@/features/city'
import { usePlanner } from '@/features/planner'

export const Route = createFileRoute('/plan/explore')({ component: ExplorePage })

function ExplorePage() {
  const navigate = useNavigate()
  const city = cityBySlug(usePlanner((s) => s.draft.citySlug))
  if (!city) return <Navigate to="/city" replace />
  return (
    <Explore
      city={city}
      onBack={() => navigate({ to: '/city' })}
      onNext={() => navigate({ to: '/plan/map' })}
    />
  )
}
