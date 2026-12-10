import { createFileRoute, Link } from '@tanstack/react-router'
import { ChevronLeft } from 'lucide-react'
import { useEffect } from 'react'
import { z } from 'zod'
import { useArea } from '@/features/area'
import { ItineraryDetail, type Stop, useStopHover } from '@/features/itinerary'
import { flyToPlace, useMainMap } from '@/features/map'
import {
  PlanError,
  PlanLoading,
  planSettings,
  useCancelPlan,
  usePlanner,
  usePlanQuery,
} from '@/features/planner'
import { Button } from '@/shared/ui/button'
import { Notice } from '@/shared/ui/notice'

function AlternativePage() {
  const { alt } = Route.useParams()
  const plan = Route.useSearch({ select: planSettings })
  const { day = 0, poi = null } = Route.useSearch()
  const navigate = Route.useNavigate()
  const query = usePlanQuery(plan)
  const focus = usePlanner((s) => s.focus)
  const updateDraft = usePlanner((s) => s.updateDraft)
  const cancelPlan = useCancelPlan()
  const map = useMainMap()
  const area = useArea()

  const setHover = useStopHover((s) => s.set)
  const clearHover = useStopHover((s) => s.clear)

  useEffect(() => focus(alt, day), [alt, day, focus])
  useEffect(() => () => clearHover('list'), [clearHover])

  const alternative = query.data?.alternatives.find((a) => a.id === alt)

  // A place opens its card on the map (?poi=, so it can be linked); start and end have none.
  const openStop = (stop: Stop) => {
    if (!stop.position || !map) return
    if (stop.kind === 'place') {
      flyToPlace(map, stop.position)
      navigate({ search: (prev) => ({ ...prev, poi: stop.id }), replace: true })
    } else {
      map.flyTo({ center: stop.position, zoom: Math.max(map.getZoom(), 15), duration: 700 })
      navigate({ search: (prev) => ({ ...prev, poi: undefined }), replace: true })
    }
  }
  // Hovering a stop lights it up on the map and brings it to the middle.
  const hoverStop = (stop: Stop | null) => {
    if (!stop) return clearHover('list')
    setHover(stop.id, 'list')
    if (stop.position) map?.easeTo({ center: stop.position, duration: 500 })
  }
  const editPlan = () => {
    updateDraft(plan)
    navigate({ to: '/plan' })
  }

  if (query.isPending) {
    return (
      <PlanLoading
        search={plan}
        onCancel={() => {
          cancelPlan(plan)
          editPlan()
        }}
      />
    )
  }

  const back = (
    <Button variant="secondary" asChild className="shrink-0 pr-3.5 pl-2.5">
      <Link to="/plan/results" search={plan}>
        <ChevronLeft strokeWidth={1.8} aria-hidden /> All routes
      </Link>
    </Button>
  )

  return (
    <div className="flex flex-col gap-4 px-[22px] pt-1.5 pb-6">
      {!alternative && back}
      {query.error && (
        <PlanError error={query.error} onRetry={() => query.refetch()} onEdit={editPlan} />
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
          onDayChange={(next) =>
            navigate({ search: (prev) => ({ ...prev, day: next, poi: undefined }) })
          }
          selectedStopId={poi}
          onStopClick={openStop}
          onStopHover={hoverStop}
          timeZone={area.timezone}
          back={back}
        />
      )}
    </div>
  )
}

export const Route = createFileRoute('/plan/results/$alt')({
  validateSearch: z.object({
    day: z.number().int().min(0).optional(),
    poi: z.string().optional(),
  }),
  component: AlternativePage,
})
