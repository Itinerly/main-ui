import { useNavigate } from '@tanstack/react-router'
import type { City } from '@/features/city'
import { usePois } from '@/features/places'
import { addMinutesToClock } from '@/shared/lib/format'
import { Button, IconButton } from '@/shared/ui/button'
import { Stepper } from '@/shared/ui/field'
import { Alert } from '@/shared/ui/notice'
import { Page } from '@/shared/ui/page'
import type { Problem } from './filter'
import { PlacePicker } from './PlacePicker'
import { clampEnd, clockMinutes, earliestEnd, LATEST_END } from './request'
import { usePlanner } from './store'

function whyText(problem: Problem): { title: string; text: string } {
  switch (problem.kind) {
    case 'must':
      return {
        title: 'These places do not fit',
        text: `Your ${problem.count} required place${problem.count === 1 ? '' : 's'} need${problem.count === 1 ? 's' : ''} about ${problem.hoursNeeded} hour${problem.hoursNeeded === 1 ? '' : 's'} of visiting alone. Add time or remove a place.`,
      }
    case 'avoid':
      return {
        title: 'Every route passes a place you avoid',
        text: 'Remove a place from the avoid list, or add time.',
      }
    case 'none':
      return {
        title: 'No route found',
        text: 'Nothing fits between those times. End later or start somewhere else.',
      }
  }
}

/**
 * Screen 3 of the flow: places that must be in the day and places that must not. The same screen
 * shows why no route was found (the design's error state), with the end time to change.
 */
export function PlacesStep({
  city,
  problem,
  onBuild,
}: {
  city: City
  problem?: Problem
  onBuild: () => void
}) {
  const navigate = useNavigate()
  const pois = usePois(city)
  const { draft, update } = usePlanner()
  const taken = [...draft.must, ...draft.avoid].map((p) => p.id)
  const why = problem && whyText(problem)
  const endAt = clampEnd(draft.startTime, draft.endTime)

  return (
    <Page>
      <header className="flex items-center gap-3">
        <IconButton icon="back" label="Back" onClick={() => navigate({ to: '/plan' })} />
        <h1 className="flex-1 text-title">Any specific places?</h1>
        <span className="text-footnote text-ink-muted">2 of 2</span>
      </header>

      {why && <Alert title={why.title}>{why.text}</Alert>}

      <PlacePicker
        label="Must include"
        tone="must"
        pois={pois}
        picked={draft.must}
        taken={taken}
        onAdd={(place) => update({ must: [...draft.must, place] })}
        onRemove={(id) => update({ must: draft.must.filter((p) => p.id !== id) })}
      />
      <PlacePicker
        label="Avoid"
        tone="avoid"
        pois={pois}
        picked={draft.avoid}
        taken={taken}
        onAdd={(place) => update({ avoid: [...draft.avoid, place] })}
        onRemove={(id) => update({ avoid: draft.avoid.filter((p) => p.id !== id) })}
      />

      {problem && (
        <Stepper
          label="End at"
          value={endAt}
          onLess={() =>
            update({ endTime: clampEnd(draft.startTime, addMinutesToClock(endAt, -30)) })
          }
          onMore={() => update({ endTime: addMinutesToClock(endAt, 30) })}
          lessDisabled={clockMinutes(endAt) <= clockMinutes(earliestEnd(draft.startTime))}
          moreDisabled={endAt === LATEST_END}
        />
      )}

      <div className="mt-auto flex flex-col gap-3 lg:mt-4">
        {!problem && (
          <p className="text-center text-footnote text-ink-muted">Both lists are optional.</p>
        )}
        <Button onClick={onBuild}>Build routes</Button>
      </div>
    </Page>
  )
}
