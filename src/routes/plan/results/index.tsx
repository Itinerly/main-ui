import { createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { sheetFit } from '@/app/sheet'
import { useEditPlan } from '@/app/useEditPlan'
import { useArea } from '@/features/area'
import {
  AlternativeList,
  planNotices,
  SearchOutcomes,
  TimetableNoticeBanner,
  useRouteNames,
} from '@/features/itinerary'
import { dayOfTrip, planSettings, tripDates, usePlanQuery } from '@/features/planner'
import { BackLabel, backButtonClass } from '@/shared/ui/back-button'
import { DaySwitch } from '@/shared/ui/day-switch'

const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six']

/** The routes of a solved plan, to compare. */
function ResultsPage() {
  const search = Route.useSearch({ select: planSettings })
  const day = dayOfTrip(Route.useSearch({ select: (s) => s.day }), search.days.length)
  const dates = tripDates(search)
  const { data: plan } = usePlanQuery(search)
  const names = useRouteNames(plan?.alternatives)
  const navigate = useNavigate()
  const router = useRouter()
  const editPlan = useEditPlan()
  const area = useArea()
  if (!plan) return null

  const found = plan.alternatives.length
  const routeLink = (alt: string) =>
    ({
      to: '/plan/results/$alt',
      params: { alt },
      search: { ...search, day: day ?? undefined },
    }) as const

  return (
    <div ref={sheetFit} className="flex shrink-0 flex-col">
      <div
        data-sheet-grip
        className="sticky top-0 z-10 flex flex-col gap-2 bg-panel px-4 pb-2.5 max-md:touch-none max-md:select-none md:pt-1"
      >
        <button type="button" onClick={editPlan} className={backButtonClass}>
          <BackLabel>Edit plan</BackLabel>
        </button>
        {found > 0 && (
          <>
            <h1 className="text-lg leading-tight font-semibold md:sr-only">
              {COUNT[found] ?? found} {found === 1 ? 'route' : 'routes'} through {area.name}
            </h1>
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
          </>
        )}
      </div>

      <div className="flex flex-col gap-2.5 px-4 pb-safe">
        <TimetableNoticeBanner notices={planNotices(plan, day)} />
        <SearchOutcomes searches={plan.searches} areaName={area.name} />
        <AlternativeList
          plan={plan}
          names={names}
          requested={search.count}
          dates={dates}
          day={day}
          hrefFor={(alt) => router.buildLocation(routeLink(alt)).href}
          onOpen={(alt) => navigate(routeLink(alt))}
          onEdit={editPlan}
        />
      </div>
    </div>
  )
}

export const Route = createFileRoute('/plan/results/')({ component: ResultsPage })
