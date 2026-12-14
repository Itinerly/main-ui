import { createFileRoute, Outlet, useNavigate, useParams } from '@tanstack/react-router'
import { useEffect } from 'react'
import { DeadEnd } from '@/app/DeadEnd'
import { useEditPlan } from '@/app/useEditPlan'
import { useArea } from '@/features/area'
import {
  dayOfTrip,
  PlacesDoNotFit,
  PlanError,
  PlanLoading,
  planSettings,
  planState,
  ReplanBar,
  type ResultsSearch,
  resultsSearchSchema,
  switchArea,
  useCancelPlan,
  usePlanner,
  usePlanQuery,
} from '@/features/planner'
import { BackLabel, backButtonClass } from '@/shared/ui/back-button'

/**
 * A plan, whose settings live in this route's URL. It puts the plan on the map, and has a page for
 * each state of it. The child pages (the list, one route) are for a solved one.
 */
function ResultsLayout() {
  const { area } = Route.useSearch()
  // A city the server does not have: `useArea` stands in another, which this plan does not fit.
  return useArea().slug === area ? (
    <PlanPages />
  ) : (
    <DeadEnd title="This city is not available">
      The plan is for a city Itinerly cannot plan in right now.
    </DeadEnd>
  )
}

function PlanPages() {
  const search = Route.useSearch({ select: planSettings })
  const pickedDay = dayOfTrip(Route.useSearch({ select: (s) => s.day }), search.days.length)
  const alt = useParams({ strict: false, select: (params) => params.alt ?? null })
  // One day is always open on a route: the first until another is picked.
  const day = alt === null ? pickedDay : (pickedDay ?? 0)
  const showPlan = usePlanner((s) => s.showPlan)
  useEffect(() => showPlan(search, alt, day), [search, alt, day, showPlan])

  const navigate = useNavigate()
  const editPlan = useEditPlan()
  const cancelPlan = useCancelPlan()
  const query = usePlanQuery(search)
  const state = planState(search, query)

  if (state.status === 'solving') {
    const cancel = () => {
      cancelPlan(search)
      editPlan()
    }
    return <PlanLoading search={search} onCancel={cancel} />
  }
  if (state.status === 'misfit') {
    return (
      <PlacesDoNotFit
        // Another plan that does not fit starts over from its own settings.
        key={JSON.stringify(search)}
        search={search}
        misfit={state.misfit}
        onBack={editPlan}
        onReplan={(next) => navigate({ to: '/plan/results', search: next })}
      />
    )
  }
  return (
    <>
      {state.status === 'failed' ? (
        <div className="flex shrink-0 flex-col gap-2.5 px-4 pb-safe md:pt-1">
          <button type="button" onClick={editPlan} className={backButtonClass}>
            <BackLabel>Edit plan</BackLabel>
          </button>
          <PlanError error={state.error} onRetry={() => query.refetch()} onEdit={editPlan} />
        </div>
      ) : (
        <Outlet />
      )}
      <ReplanBar onReplan={(next) => navigate({ to: '/plan/results', search: next })} />
    </>
  )
}

function BadLink() {
  return (
    <DeadEnd title="This plan link is incomplete">
      Some of its settings are missing or not valid.
    </DeadEnd>
  )
}

export const Route = createFileRoute('/plan/results')({
  // A function, so links in the app are typed by what the schema returns, not what it accepts.
  validateSearch: (raw: Record<string, unknown>): ResultsSearch => resultsSearchSchema.parse(raw),
  // A plan opens in its own city, whichever was picked before. Not when a link is only hovered.
  beforeLoad: ({ search, preload }) => {
    if (!preload) switchArea(search.area)
  },
  component: ResultsLayout,
  errorComponent: BadLink,
})
