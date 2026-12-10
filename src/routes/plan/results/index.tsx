import { createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { ChevronLeft } from 'lucide-react'
import { useEffect } from 'react'
import { z } from 'zod'
import { AlternativeList, planNotice, RouteSort, TimetableNoticeBanner } from '@/features/itinerary'
import {
  PlanError,
  PlanLoading,
  planSettings,
  useCancelPlan,
  usePlanner,
  usePlanQuery,
} from '@/features/planner'
import { Button } from '@/shared/ui/button'

function ResultsPage() {
  const plan = Route.useSearch({ select: planSettings })
  const { sort = 'score' } = Route.useSearch()
  const query = usePlanQuery(plan)
  const navigate = useNavigate()
  const router = useRouter()
  const focus = usePlanner((s) => s.focus)
  const updateDraft = usePlanner((s) => s.updateDraft)
  const cancelPlan = useCancelPlan()

  useEffect(() => focus(null), [focus])
  const notice = query.data ? planNotice(query.data) : null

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

  const editButton = (
    <Button variant="secondary" onClick={editPlan} className="shrink-0 pr-3.5 pl-2.5">
      <ChevronLeft strokeWidth={1.8} aria-hidden /> Edit plan
    </Button>
  )

  return (
    <div className="flex flex-col">
      <div className="sticky top-0 z-10 flex items-center gap-2 bg-panel px-[22px] pt-1.5 pb-3.5">
        {editButton}
        {query.data && (
          <RouteSort
            value={sort}
            onChange={(next) =>
              navigate({ to: '.', search: (prev) => ({ ...prev, sort: next }), replace: true })
            }
          />
        )}
      </div>

      <div className="flex flex-col gap-3 px-[22px] pb-[22px]">
        {query.error && (
          <PlanError error={query.error} onRetry={() => query.refetch()} onEdit={editPlan} />
        )}
        {notice && <TimetableNoticeBanner notice={notice} />}
        {query.data && (
          <AlternativeList
            plan={query.data}
            requested={plan.count}
            sort={sort}
            hrefFor={(alt) =>
              router.buildLocation({ to: '/plan/results/$alt', params: { alt }, search: plan }).href
            }
            onOpen={(alt) => navigate({ to: '/plan/results/$alt', params: { alt }, search: plan })}
          />
        )}
      </div>
    </div>
  )
}

export const Route = createFileRoute('/plan/results/')({
  validateSearch: z.object({ sort: z.enum(['score', 'travel', 'walking']).optional() }),
  component: ResultsPage,
})
