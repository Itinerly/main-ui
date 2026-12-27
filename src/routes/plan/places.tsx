import { createFileRoute, Navigate, useNavigate } from '@tanstack/react-router'
import { cityBySlug } from '@/features/city'
import { PlacesStep, useBuild, usePlanner } from '@/features/planner'
import { env } from '@/shared/config/env'

export const Route = createFileRoute('/plan/places')({ component: PlacesPage })

function PlacesPage() {
  const navigate = useNavigate()
  const city = cityBySlug(usePlanner((s) => s.draft.citySlug))
  const build = useBuild(city ?? ({ slug: '' } as never))
  if (!city) return <Navigate to="/city" replace />
  // An old link: there are no places to choose without personalization.
  if (!env.personalization) return <Navigate to="/plan" replace />
  return (
    <PlacesStep
      city={city}
      onBuild={() => {
        if (build()) navigate({ to: '/routes', search: { route: 0 } })
      }}
    />
  )
}
