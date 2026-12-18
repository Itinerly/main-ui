import { useState } from 'react'
import { placeName, usePois } from '@/features/pois'
import { formatMinutes } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button'
import { Notice } from '@/shared/ui/notice'
import { differs, hoursLong, moveEnds } from './days'
import { SettingCard, Stepper } from './fields'
import { type PickedPlace, PickedPlaces } from './PickedPlaces'
import { PlacesHeader } from './PlacesHeader'
import { placesPicked } from './places'
import type { DaySettings, PlanSearch } from './search'

function explain(search: PlanSearch): string {
  const one = placesPicked(search.places, 'must').length === 1
  // The backend says which, but in its own words: not something to show.
  const which = one ? 'It is' : 'At least one of them is'
  const wayOut = one ? 'Add time or remove it.' : 'Add time or remove a place.'
  return `${which} closed, too far away for the time you have, or left out by your preferences. ${wayOut}`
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
  /** Back to the form. */
  onBack: () => void
  onReplan: (search: PlanSearch) => void
}

/**
 * Instead of the results, when a must-visit place cannot be visited: the two things that help, time
 * and fewer places, right here. The changes are this page's own until the trip is planned again.
 */
export function PlacesDoNotFit({ search, onBack, onReplan }: PlacesDoNotFitProps) {
  const { data: pois } = usePois()
  const [{ days, places }, setChanged] = useState(search)
  const ids = placesPicked(places, 'must')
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
    const visit = pois?.find((p) => p.id === id)?.visit_duration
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
          {explain(search)}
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
