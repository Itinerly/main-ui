import { useRef } from 'react'
import { Button } from '@/shared/ui/button'
import { ErrorCard } from '@/shared/ui/status-card'
import { AlternativeCard } from './AlternativeCard'
import { litRoute, useRouteInView, viewedRoute } from './inView'
import { byScore, type Plan, routeLetter } from './model'
import { useScrolledTo } from './useScrolledTo'

interface AlternativeListProps {
  plan: Plan
  /** Each route's name, by its id. */
  names: Map<string, string>
  requested: number
  /** The date of each day, in order. */
  dates: string[]
  /** The day the cards describe, or null for the whole trip. */
  day: number | null
  hrefFor: (id: string) => string
  onOpen: (id: string) => void
  /** Back to the settings, when no route fits them. */
  onEdit: () => void
}

/**
 * Best trip first, whichever day is open, so the routes keep their places between days. The route
 * scrolled to or clicked lights up here, and on the map, which frames it.
 */
export function AlternativeList({
  plan,
  names,
  requested,
  dates,
  day,
  hrefFor,
  onOpen,
  onEdit,
}: AlternativeListProps) {
  const inViewId = useRouteInView((s) => litRoute(s, plan))
  const view = useRouteInView((s) => s.view)
  const list = useRef<HTMLDivElement>(null)
  const clicked = useRouteInView((s) => (s.by === 'scroll' ? null : viewedRoute(s, plan)))
  useScrolledTo(
    list,
    (id, byHand) => {
      // Only scrolling by hand goes on from a route that was clicked.
      const now = useRouteInView.getState()
      if (byHand || now.by === 'scroll' || !viewedRoute(now, plan)) view(plan, id, 'scroll')
    },
    clicked,
    onOpen,
  )
  const alternatives = byScore(plan.alternatives)
  if (alternatives.length === 0) {
    return (
      <ErrorCard
        title="No route fits these settings"
        actions={<Button onClick={onEdit}>Edit plan</Button>}
      >
        Allow more time, or leave fewer places out.
      </ErrorCard>
    )
  }
  return (
    <div className="flex flex-col gap-2 md:gap-2.5">
      <div ref={list} className="flex flex-col gap-2 md:gap-2.5">
        {alternatives.map((alternative) => (
          <AlternativeCard
            key={alternative.id}
            alternative={alternative}
            name={names.get(alternative.id) ?? `Route ${alternative.number}`}
            dates={dates}
            day={day}
            letter={routeLetter(plan, alternative.id)}
            href={hrefFor(alternative.id)}
            inView={alternative.id === inViewId}
            onView={(id) => view(plan, id, 'click')}
            onOpen={onOpen}
          />
        ))}
      </div>

      {alternatives.length < requested && (
        <p className="text-[13px] text-muted-foreground">
          The solver found {alternatives.length === 1 ? 'only one route' : 'fewer distinct routes'}{' '}
          for these settings. A longer day usually gives more.
        </p>
      )}
    </div>
  )
}
