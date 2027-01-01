import { createFileRoute, Navigate, useNavigate } from '@tanstack/react-router'
import { Explore } from '@/features/area'
import { cityBySlug } from '@/features/city'
import { useIsBuilt, usePlanner } from '@/features/planner'

export const Route = createFileRoute('/plan/explore')({ component: ExplorePage })

function ExplorePage() {
  const navigate = useNavigate()
  const city = cityBySlug(usePlanner((s) => s.draft.citySlug))
  const submitted = usePlanner((s) => s.submitted)
  const built = useIsBuilt(submitted)
  if (!city) return <Navigate to="/city" replace />
  return (
    <Explore
      city={city}
      onBack={() => navigate({ to: '/city' })}
      onRoutes={() => {
        // Routes already built are shown; otherwise the traveller says what to build.
        if (built && submitted?.request.city === city.slug) {
          navigate({ to: '/routes', search: { route: 0 } })
        } else navigate({ to: '/plan' })
      }}
    />
  )
}
