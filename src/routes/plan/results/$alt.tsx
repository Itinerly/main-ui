import { createFileRoute, Link } from '@tanstack/react-router'
import { useEffect } from 'react'
import { z } from 'zod'
import { useKeepOffline } from '@/app/offline'
import { useArea } from '@/features/area'
import {
  ItineraryDetail,
  routeLetter,
  type Stop,
  stopKey,
  useRouteNames,
  useStopInView,
} from '@/features/itinerary'
import { centreOn, flyToPlace, STOP_ZOOM, useMainMap } from '@/features/map'
import {
  dayOfTrip,
  PlaceMark,
  PlacesDoNotFit,
  PlanError,
  PlanLoading,
  placesMisfit,
  planSettings,
  tripDates,
  useCancelPlan,
  useLastRouteStore,
  usePlacePicks,
  usePlanner,
  usePlanQuery,
} from '@/features/planner'
import { BackButton, BackLabel } from '@/shared/ui/back-button'
import { Notice } from '@/shared/ui/notice'

function AlternativePage() {
  const { alt } = Route.useParams()
  const plan = Route.useSearch({ select: planSettings })
  const { day: dayInUrl, poi = null } = Route.useSearch()
  const pickedDay = dayOfTrip(dayInUrl, plan.days.length)
  // One day is always open: the first until another is picked.
  const day = pickedDay ?? 0
  const navigate = Route.useNavigate()
  const query = usePlanQuery(plan)
  const names = useRouteNames(query.data?.alternatives)
  const showPlan = usePlanner((s) => s.showPlan)
  const updateDraft = usePlanner((s) => s.updateDraft)
  const cancelPlan = useCancelPlan()
  const { settings } = usePlacePicks()
  const map = useMainMap()
  const area = useArea()

  const viewStop = useStopInView((s) => s.view)

  useEffect(() => showPlan(plan, alt, day), [plan, alt, day, showPlan])

  const alternative = query.data?.alternatives.find((a) => a.id === alt)
  const name = alternative && (names.get(alt) ?? `Route ${alternative.number}`)

  // The start page leads back here next time.
  const remember = useLastRouteStore((s) => s.remember)
  useEffect(() => {
    if (query.data && name) {
      remember({ search: plan, plan: query.data, alt, name })
    }
  }, [plan, query.data, alt, name, remember])
  useKeepOffline(alternative && query.data, alt)

  const closeCard = () =>
    navigate({ search: (prev) => ({ ...prev, poi: undefined }), replace: true })
  // A click brings a stop into view, and one more opens it, so a double click does both. A place
  // opens its card on the map (?poi=, so it can be linked); start and end have none.
  const clickStop = (stop: Stop) => {
    if (!stop.position || !map) return
    const key = stopKey(stop)
    if (key !== (poi ?? useStopInView.getState().key)) {
      viewStop(key, 'click')
      if (poi) closeCard()
      return
    }
    viewStop(key, 'open')
    if (stop.kind === 'place') {
      flyToPlace(map, stop.position)
      navigate({ search: (prev) => ({ ...prev, poi: stop.id }), replace: true })
    } else {
      centreOn(map, stop.position, STOP_ZOOM)
    }
  }
  const editPlan = () => {
    updateDraft(settings)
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

  const misfit = placesMisfit(plan, query)
  if (misfit) {
    return (
      <PlacesDoNotFit
        // Another plan that does not fit starts over from its own settings.
        key={JSON.stringify(plan)}
        search={plan}
        misfit={misfit}
        onBack={editPlan}
        onReplan={(next) => navigate({ to: '/plan/results', search: next })}
      />
    )
  }

  const back = (
    <BackButton asChild>
      <Link to="/plan/results" search={{ ...plan, day: pickedDay ?? undefined }}>
        <BackLabel>All routes</BackLabel>
      </Link>
    </BackButton>
  )

  return (
    <div className="flex shrink-0 flex-col gap-3 px-4 pb-safe">
      {!alternative && <div className="pt-1">{back}</div>}
      {query.error && (
        <PlanError error={query.error} onRetry={() => query.refetch()} onEdit={editPlan} />
      )}
      {query.data && !alternative && (
        <Notice tone="info" title="This route is not in the plan any more">
          The solver may have found different routes this time. Pick one from the list.
        </Notice>
      )}
      {query.data && alternative && name && (
        <ItineraryDetail
          alternative={alternative}
          name={name}
          letter={routeLetter(query.data, alt)}
          dates={tripDates(plan)}
          day={day}
          onDayChange={(next) => {
            viewStop(null)
            navigate({ search: (prev) => ({ ...prev, day: next, poi: undefined }) })
          }}
          selectedStopId={poi}
          onStopClick={clickStop}
          onReadOn={closeCard}
          stopMark={({ id }) => <PlaceMark pick={settings.places[id]} />}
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
