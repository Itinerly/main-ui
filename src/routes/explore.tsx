import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { usePlanner } from '@/features/planner'
import { ExplorePanel } from '@/features/pois'

/**
 * Explore has no side panel: the map takes the full width and shows every place. The
 * selected place is in the URL (?poi=), so it can be linked. The map layers live in
 * app/MapLayers, because they must sit inside the map.
 */
function ExplorePage() {
  const planShown = usePlanner((s) => s.active !== null)
  return (
    <div className="pointer-events-none absolute left-3 top-3 z-10">
      <ExplorePanel planShown={planShown} />
    </div>
  )
}

export const Route = createFileRoute('/explore')({
  validateSearch: z.object({ poi: z.string().optional() }),
  component: ExplorePage,
})
