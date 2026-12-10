import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { ExplorePanel } from '@/features/pois'

/**
 * Every place, best known first, in the sidebar; every place on the map. The selected place is
 * in the URL (?poi=), so it can be linked. The map layers live in app/MapLayers, because they
 * must sit inside the map.
 */
function ExplorePage() {
  const { poi } = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <ExplorePanel
      selectedId={poi ?? null}
      onSelect={(id) => navigate({ search: id ? { poi: id } : {}, replace: true })}
    />
  )
}

export const Route = createFileRoute('/explore')({
  validateSearch: z.object({ poi: z.string().optional() }),
  component: ExplorePage,
})
