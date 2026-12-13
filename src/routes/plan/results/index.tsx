import { createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'
import { z } from 'zod'
import { sheetFit } from '@/app/sheet'
import { useArea } from '@/features/area'
import {
  AlternativeList,
  planNotices,
  SearchOutcomes,
  TimetableNoticeBanner,
  useRouteNames,
} from '@/features/itinerary'
import {
  dayOfTrip,
  PlacesDoNotFit,
  PlanError,
  PlanLoading,
  placesMisfit,
  planSettings,
  tripDates,
  useCancelPlan,
  usePlacePicks,
  usePlanner,
  usePlanQuery,
} from '@/features/planner'
import { BackButton, BackLabel } from '@/shared/ui/back-button'
import { DaySwitch } from '@/shared/ui/day-switch'

const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six']

function ResultsPage() {
  const plan = Route.useSearch({ select: planSettings })
  const { day: dayInUrl } = Route.useSearch()
  const day = dayOfTrip(dayInUrl, plan.days.length)
  const dates = tripDates(plan)
  const query = usePlanQuery(plan)
  const names = useRouteNames(query.data?.alternatives)
  const navigate = useNavigate()
  const router = useRouter()
  const showPlan = usePlanner((s) => s.showPlan)
  const updateDraft = usePlanner((s) => s.updateDraft)
  const cancelPlan = useCancelPlan()
  const { settings } = usePlacePicks()
  const area = useArea()

  useEffect(() => showPlan(plan, null, day), [plan, day, showPlan])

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

  const found = query.data?.alternatives.length ?? 0
  const openSearch = { ...plan, day: day ?? undefined }

  return (
    <div ref={sheetFit} className="flex shrink-0 flex-col">
      <div
        data-sheet-grip
        className="sticky top-0 z-10 flex flex-col gap-2 bg-panel px-4 pb-2.5 max-md:touch-none max-md:select-none md:pt-1"
      >
        <BackButton onClick={editPlan} className="self-start">
          <BackLabel>Edit plan</BackLabel>
        </BackButton>
        {found > 0 && (
          <h1 className="text-lg leading-tight font-semibold md:sr-only">
            {COUNT[found] ?? found} {found === 1 ? 'route' : 'routes'} through {area.name}
          </h1>
        )}
        {found > 0 && (
          <DaySwitch
            dates={dates}
            value={day}
            onChange={(next) =>
              navigate({
                to: '.',
                search: (prev) => ({ ...prev, day: next ?? undefined }),
                replace: true,
              })
            }
          />
        )}
      </div>

      <div className="flex flex-col gap-2.5 px-4 pb-safe">
        {query.error && (
          <PlanError error={query.error} onRetry={() => query.refetch()} onEdit={editPlan} />
        )}
        {query.data && <TimetableNoticeBanner notices={planNotices(query.data, day)} />}
        {query.data && <SearchOutcomes searches={query.data.searches} areaName={area.name} />}
        {query.data && (
          <AlternativeList
            plan={query.data}
            names={names}
            requested={plan.count}
            dates={dates}
            day={day}
            hrefFor={(alt) =>
              router.buildLocation({
                to: '/plan/results/$alt',
                params: { alt },
                search: openSearch,
              }).href
            }
            onOpen={(alt) =>
              navigate({ to: '/plan/results/$alt', params: { alt }, search: openSearch })
            }
            onEdit={editPlan}
          />
        )}
      </div>
    </div>
  )
}

export const Route = createFileRoute('/plan/results/')({
  validateSearch: z.object({
    /** The day to show of every route, from 0. Without it, the whole trip. */
    day: z.number().int().min(0).optional(),
  }),
  component: ResultsPage,
})
