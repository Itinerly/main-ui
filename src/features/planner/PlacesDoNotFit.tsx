import { ChevronLeft } from 'lucide-react'
import { useState } from 'react'
import { ApiError, type Poi } from '@/api'
import type { Plan } from '@/features/itinerary'
import { closedOn, usePois } from '@/features/pois'
import { formatMinutes } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button'
import { Notice } from '@/shared/ui/notice'
import { differs, hoursLong, moveEnds, tripDates } from './days'
import { SettingCard, Stepper } from './fields'
import { PickedPlace } from './PickedPlace'
import { placeName, placesPicked } from './places'
import type { DaySettings, PlanSearch } from './search'

/** Why the must-visit places kept a plan from being made. */
type Misfit =
  /** Each can be visited, but no route has the time for all of them. */
  | 'time'
  /** One of them cannot be visited at all: closed, or too far for the hours given. */
  | 'unreachable'

/**
 * Whether planning failed because of the must-visit places, or null. The backend says it in two
 * ways: no routes at all, or a refusal (a 422 that is not about a field of the request).
 */
export function placesMisfit(
  search: PlanSearch,
  { data, error }: { data: Plan | undefined; error: Error | null },
): Misfit | null {
  if (placesPicked(search.places, 'must').length === 0) return null
  if (error) return error instanceof ApiError && error.isUnplannable ? 'unreachable' : null
  return data?.alternatives.length === 0 ? 'time' : null
}

/** How long the places take to visit, or null when that is not known for each of them. */
function visitMinutes(ids: string[], pois: Poi[] | undefined): number | null {
  let total = 0
  for (const id of ids) {
    const visit = pois?.find((poi) => poi.id === id)?.visit_duration
    if (!visit) return null
    total += visit.avg_m
  }
  return total
}

function explain(misfit: Misfit, search: PlanSearch, pois: Poi[] | undefined): string {
  const ids = placesPicked(search.places, 'must')
  const one = ids.length === 1
  const wayOut = one ? 'Add time or remove it.' : 'Add time or remove a place.'
  if (misfit === 'unreachable') {
    const which = one ? 'It is' : 'At least one of them is'
    return `${which} closed, or too far away for the time you have. ${wayOut}`
  }
  const needed = visitMinutes(ids, pois)
  const available = search.days.reduce((sum, day) => sum + hoursLong(day) * 60, 0)
  const places = one ? 'Your must-visit place takes' : `Your ${ids.length} must-visit places take`
  return needed === null
    ? `There is no route with ${one ? 'it' : 'all of them'} in the ${formatMinutes(available)} you have. ${wayOut}`
    : `${places} about ${formatMinutes(needed)}, not counting travel. You have ${formatMinutes(available)}. ${wayOut}`
}

/** `'8'` or `'7.5'` hours, or `'6–8'` when the days differ. */
function hoursShown(days: DaySettings[]): string {
  const hours = days.map(hoursLong)
  const [least, most] = [Math.min(...hours), Math.max(...hours)].map((h) =>
    String(Math.round(h * 10) / 10),
  )
  return least === most ? String(least) : `${least}–${most}`
}

interface PlacesDoNotFitProps {
  search: PlanSearch
  misfit: Misfit
  /** Back to the form. */
  onBack: () => void
  onReplan: (search: PlanSearch) => void
}

/**
 * Instead of the results, when the must-visit places do not fit: the two things that help, time
 * and fewer places, right here. The changes are this page's own until the trip is planned again.
 */
export function PlacesDoNotFit({ search, misfit, onBack, onReplan }: PlacesDoNotFitProps) {
  const { data: pois } = usePois()
  const [{ days, places }, setChanged] = useState(search)
  const ids = placesPicked(places, 'must')
  const dates = tripDates(search)
  const [longer, shorter] = [moveEnds(days, 60), moveEnds(days, -60)]
  const changed = days !== search.days || places !== search.places
  const [first] = days as [DaySettings]
  const hoursDiffer = differs(days, 'from') || differs(days, 'to')

  const remove = (id: string) =>
    setChanged((s) => {
      const { [id]: _removed, ...rest } = s.places
      return { ...s, places: rest }
    })

  const note = (id: string) => {
    const poi = pois?.find((p) => p.id === id)
    if (poi && dates.every((date) => closedOn(poi, date))) {
      return { note: dates.length > 1 ? 'Closed on these days' : 'Closed that day', problem: true }
    }
    const visit = poi?.visit_duration
    return { note: visit ? `About ${formatMinutes(visit.avg_m)}` : 'Must visit' }
  }

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <div className="flex flex-col gap-3 px-4 pt-1 pb-3">
        <header className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Back to the plan"
            onClick={onBack}
            className="-my-1 -ml-2 grid size-8 shrink-0 place-items-center rounded-control text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            <ChevronLeft className="size-5" strokeWidth={1.8} aria-hidden />
          </button>
          <h1 className="font-serif text-[24px] leading-none font-normal">Any special places?</h1>
        </header>

        <Notice
          tone="error"
          title={
            placesPicked(search.places, 'must').length === 1
              ? 'This place does not fit'
              : 'These places do not fit'
          }
        >
          {explain(misfit, search, pois)}
        </Notice>

        {ids.length === 0 ? (
          <p className="rounded-card border border-dashed border-control-border px-3.5 py-2.5 text-[13px] text-subtle">
            No must-visit places left. We choose the places for you.
          </p>
        ) : (
          <ul
            aria-label="Must visit"
            className="flex flex-col divide-y divide-divider rounded-card border border-control-border bg-control"
          >
            {ids.map((id) => (
              <PickedPlace
                key={id}
                pick="must"
                name={pois ? placeName(id, pois) : 'Loading…'}
                {...note(id)}
                onRemove={() => remove(id)}
              />
            ))}
          </ul>
        )}

        <SettingCard>
          <span className="flex flex-col gap-0.5">
            <span className="text-sm">{days.length > 1 ? 'Hours a day' : 'Hours'}</span>
            <span className="text-xs text-muted-foreground">
              {hoursDiffer ? 'Moves the end of every day' : `${first.from}–${first.to}`}
            </span>
          </span>
          <Stepper
            value={0}
            display={hoursShown(days)}
            min={shorter ? -1 : 0}
            max={longer ? 1 : 0}
            unit="hours"
            onChange={(step) => {
              const moved = step > 0 ? longer : shorter
              if (moved) setChanged((s) => ({ ...s, days: moved }))
            }}
          />
        </SettingCard>
      </div>

      <div className="sticky bottom-0 mt-auto border-t bg-panel px-4 pt-3 pb-safe">
        <Button
          type="button"
          size="lg"
          className="w-full"
          disabled={!changed}
          onClick={() => onReplan({ ...search, days, places })}
        >
          Plan again
        </Button>
      </div>
    </div>
  )
}
