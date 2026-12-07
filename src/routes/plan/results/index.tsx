import { createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { useEffect } from 'react'
import { z } from 'zod'
import { AlternativeList, planNotice, TimetableNoticeBanner } from '@/features/itinerary'
import { PlanError, PlanLoading, usePlanner, usePlanQuery } from '@/features/planner'

function ResultsPage() {
  const plan = Route.useSearch({ select: ({ sort: _sort, ...search }) => search })
  const { sort = 'score' } = Route.useSearch()
  const query = usePlanQuery(plan)
  const navigate = useNavigate()
  const router = useRouter()
  const focus = usePlanner((s) => s.focus)
  const updateDraft = usePlanner((s) => s.updateDraft)

  useEffect(() => focus(null), [focus])
  const notice = query.data ? planNotice(query.data) : null

  const editPlan = () => {
    updateDraft(plan)
    navigate({ to: '/plan' })
  }

  return (
    <div className="flex flex-col gap-4 p-5">
      <button
        type="button"
        onClick={editPlan}
        className="inline-flex items-center gap-1 self-start font-medium text-primary hover:underline"
      >
        <ArrowLeft className="size-4" aria-hidden /> Edit plan
      </button>
      <h1 className="text-xl">Choose a route</h1>

      {query.isPending && <PlanLoading />}
      {query.error && (
        <PlanError error={query.error} onRetry={() => query.refetch()} onEdit={editPlan} />
      )}
      {query.data && (
        <>
          {notice && <TimetableNoticeBanner notice={notice} />}
          <AlternativeList
            plan={query.data}
            requested={plan.count}
            sort={sort}
            onSortChange={(next) =>
              navigate({ to: '.', search: (prev) => ({ ...prev, sort: next }), replace: true })
            }
            hrefFor={(alt) =>
              router.buildLocation({ to: '/plan/results/$alt', params: { alt }, search: plan }).href
            }
            onOpen={(alt) => navigate({ to: '/plan/results/$alt', params: { alt }, search: plan })}
          />
        </>
      )}
    </div>
  )
}

export const Route = createFileRoute('/plan/results/')({
  validateSearch: z.object({ sort: z.enum(['score', 'travel', 'walking']).optional() }),
  component: ResultsPage,
})
