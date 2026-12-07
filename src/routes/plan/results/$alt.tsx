import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { useEffect } from 'react'
import { z } from 'zod'
import { useCity } from '@/features/city'
import { ItineraryDetail, type Stop } from '@/features/itinerary'
import { useMainMap } from '@/features/map'
import { PlanError, PlanLoading, usePlanner, usePlanQuery } from '@/features/planner'
import { Notice } from '@/shared/ui/notice'

function AlternativePage() {
  const { alt } = Route.useParams()
  const plan = Route.useSearch({ select: ({ day: _day, ...search }) => search })
  const { day = 0 } = Route.useSearch()
  const navigate = Route.useNavigate()
  const query = usePlanQuery(plan)
  const focus = usePlanner((s) => s.focus)
  const map = useMainMap()
  const city = useCity()

  useEffect(() => focus(alt, day), [alt, day, focus])

  const alternative = query.data?.alternatives.find((a) => a.id === alt)
  const flyTo = (stop: Stop) => {
    if (stop.position) map?.flyTo({ center: stop.position, zoom: 16, duration: 800 })
  }

  return (
    <div className="flex flex-col gap-4 p-5">
      <Link
        to="/plan/results"
        search={plan}
        className="inline-flex items-center gap-1 self-start font-medium text-primary hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden /> All routes
      </Link>

      {query.isPending && <PlanLoading />}
      {query.error && (
        <PlanError
          error={query.error}
          onRetry={() => query.refetch()}
          onEdit={() => navigate({ to: '/plan' })}
        />
      )}
      {query.data && !alternative && (
        <Notice tone="info" title="This route is not in the plan any more">
          The solver may have found different routes this time. Pick one from the list.
        </Notice>
      )}
      {alternative && (
        <ItineraryDetail
          alternative={alternative}
          dayIndex={day}
          onDayChange={(next) => navigate({ search: (prev) => ({ ...prev, day: next }) })}
          onStopClick={flyTo}
          timeZone={city.timezone}
        />
      )}
    </div>
  )
}

export const Route = createFileRoute('/plan/results/$alt')({
  validateSearch: z.object({ day: z.number().int().min(0).optional() }),
  component: AlternativePage,
})
