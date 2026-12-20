import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { useSheet } from '@/app/sheet'
import { PlaceMark, usePlacePicks } from '@/features/planner'
import { ExplorePanel } from '@/features/pois'

/**
 * Every place, best known first, in the sidebar; every place on the map. Searching by name
 * narrows both down. The selected place is in the URL (?poi=), so it can be linked. The map layers live in app/MapLayers, because they
 * must sit inside the map.
 */
function ExplorePage() {
  const { poi } = Route.useSearch()
  const navigate = Route.useNavigate()
  const { places } = usePlacePicks().settings
  const { snap, moveTo } = useSheet()
  return (
    <ExplorePanel
      selectedId={poi ?? null}
      onSelect={(id) => {
        navigate({ search: id ? { poi: id } : {}, replace: true })
        // On phones the list can cover the map the place is on.
        if (snap === 'full') moveTo('half')
      }}
      rowMark={({ id }) => places[id] && <PlaceMark pick={places[id]} />}
    />
  )
}

export const Route = createFileRoute('/explore')({
  validateSearch: z.object({ poi: z.string().optional() }),
  component: ExplorePage,
})
