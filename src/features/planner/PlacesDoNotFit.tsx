import { useState } from 'react'
import type { Poi } from '@/api'
import { closedOn, usePois } from '@/features/pois'
import { formatMinutes } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button'
import { Notice } from '@/shared/ui/notice'
import { differs, hoursLong, moveEnds, tripDates } from './days'
import { SettingCard, Stepper } from './fields'
import { type PickedPlace, PickedPlaces } from './PickedPlaces'
import { PlacesHeader } from './PlacesHeader'
import { placeName, placesPicked } from './places'
import type { Misfit } from './planState'
import type { DaySettings, PlanSearch } from './search'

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

  const row = (id: string): PickedPlace => {
    const name = pois ? placeName(id, pois) : 'Loading…'
    const poi = pois?.find((p) => p.id === id)
    if (poi && dates.every((date) => closedOn(poi, date))) {
      const note = dates.length > 1 ? 'Closed on these days' : 'Closed that day'
      return { id, name, note, problem: true }
    }
    const visit = poi?.visit_duration
    return { id, name, note: visit ? `About ${formatMinutes(visit.avg_m)}` : 'Must visit' }
  }

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <div className="flex flex-col gap-3 px-4 pt-1 pb-3">
        <PlacesHeader onBack={onBack} />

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

        <PickedPlaces
          pick="must"
          places={ids.map(row)}
          empty="No must-visit places left. We choose the places for you."
          onRemove={remove}
        />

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
