import { createFileRoute, Navigate, useNavigate } from '@tanstack/react-router'
import { Explore } from '@/features/area'
import { cityBySlug } from '@/features/city'
import { useBuild, usePlanner } from '@/features/planner'

export const Route = createFileRoute('/plan/explore')({ component: ExplorePage })

function ExplorePage() {
  const navigate = useNavigate()
  const city = cityBySlug(usePlanner((s) => s.draft.citySlug))
  const build = useBuild(city ?? ({ slug: '' } as never))
  if (!city) return <Navigate to="/city" replace />
  return (
    <Explore
      city={city}
      onBack={() => navigate({ to: '/city' })}
      onRoutes={() => {
        // The routes come with the default day; the routes' page has the way to change it.
        if (build()) navigate({ to: '/routes', search: { route: 0 } })
        else navigate({ to: '/plan' })
      }}
    />
  )
}
