import { useMemo, useRef, useState } from 'react'
import type { Poi } from '@/api'
import {
  CATEGORIES,
  findByName,
  PlacesError,
  placeName,
  poiName,
  primaryCategory,
  usePois,
} from '@/features/pois'
import { Button } from '@/shared/ui/button'
import { SearchInput } from '@/shared/ui/search-input'
import { PickedPlaces } from './PickedPlaces'
import { PlacesHeader } from './PlacesHeader'
import { PICK_ORDER, PICKS } from './picks'
import { placesPicked, usePlacePicks } from './places'
import { type PlacePick, type PlanSearch, planSearchSchema } from './search'

/** Enough to find a place by name, few enough to keep the picked ones in sight. */
const MAX_RESULTS = 5

interface ResultProps {
  poi: Poi
  picked: PlacePick | undefined
  onPick: (pick: PlacePick | null) => void
}

/** A found place with its two buttons. Pressing the chosen one again takes it back. */
function Result({ poi, picked, onPick }: ResultProps) {
  const name = poiName(poi)
  return (
    <li className="flex items-center gap-3 py-2 pr-2 pl-3.5">
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="line-clamp-2 text-sm leading-[1.3]">{name}</span>
        <span className="text-xs text-muted-foreground">
          {CATEGORIES[primaryCategory(poi.categories)].label}
        </span>
      </span>
      <span className="flex shrink-0 gap-1.5">
        {PICK_ORDER.map((pick) => {
          const { label, short, Icon } = PICKS[pick]
          const on = picked === pick
          return (
            <Button
              key={pick}
              type="button"
              size="sm"
              variant={on ? 'default' : 'outline'}
              aria-label={`${label}: ${name}`}
              aria-pressed={on}
              onClick={() => onPick(on ? null : pick)}
            >
              <Icon strokeWidth={1.8} aria-hidden />
              {short}
            </Button>
          )
        })}
      </span>
    </li>
  )
}

interface PlacesStepProps {
  /** Back to the form. What was picked is already kept. */
  onBack: () => void
  onPlan: (search: PlanSearch) => void
}

/**
 * The second and last step before planning: places to always or never visit, found by name. All of
 * it is optional. Every pick goes straight to the draft, next to the ones made on places' cards.
 */
export function PlacesStep({ onBack, onPlan }: PlacesStepProps) {
  const { settings, pick } = usePlacePicks()
  const { data: pois, error, refetch } = usePois()
  const [typed, setTyped] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const found = useMemo(() => findByName(pois ?? [], typed), [pois, typed])

  const nameOf = (id: string) => (pois ? placeName(id, pois) : error ? 'Unknown place' : 'Loading…')

  // The place moves to its list below, and the search is ready for the next one.
  const pickFound = (id: string, next: PlacePick | null) => {
    pick(id, next)
    setTyped('')
    input.current?.focus()
  }

  // The form checks its settings before this step, but the browser's history can skip it.
  const plan = () => {
    const checked = planSearchSchema.safeParse(settings)
    if (checked.success) onPlan(checked.data)
    else onBack()
  }

  return (
    <div className="flex min-h-full flex-col">
      <div className="flex flex-col gap-3 px-4 pt-1 pb-3">
        <PlacesHeader onBack={onBack} />

        <section className="flex flex-col gap-1.5">
          <SearchInput
            ref={input}
            aria-label="Search places"
            placeholder="Search places"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
          />

          {error && <PlacesError error={error} onRetry={() => refetch()} />}

          {found.length > 0 && (
            <ul
              aria-label="Found places"
              className="flex flex-col divide-y divide-divider rounded-card border border-control-border bg-control"
            >
              {found.slice(0, MAX_RESULTS).map((poi) => (
                <Result
                  key={poi.id}
                  poi={poi}
                  picked={settings.places[poi.id]}
                  onPick={(next) => pickFound(poi.id, next)}
                />
              ))}
            </ul>
          )}
          {typed.trim() && !error && (
            <p role="status" className="text-[13px] text-muted-foreground empty:hidden">
              {!pois
                ? 'Loading places…'
                : found.length === 0
                  ? 'No place has that name.'
                  : found.length > MAX_RESULTS &&
                    `${found.length - MAX_RESULTS} more. Keep typing to narrow it down.`}
            </p>
          )}
        </section>

        {PICK_ORDER.map((kind) => {
          const { label, Icon } = PICKS[kind]
          return (
            <section key={kind} className="flex flex-col gap-1.5">
              <h2 className="flex items-center gap-1.5 text-[13px] font-normal text-muted-foreground">
                <Icon className="size-3.5 text-link" strokeWidth={1.8} aria-hidden />
                {label}
              </h2>
              <PickedPlaces
                pick={kind}
                places={placesPicked(settings.places, kind).map((id) => ({
                  id,
                  name: nameOf(id),
                }))}
                empty="No places yet"
                onRemove={(id) => pick(id, null)}
              />
            </section>
          )
        })}
      </div>

      <div className="sticky bottom-0 mt-auto flex flex-col gap-2.5 border-t bg-panel px-4 pt-3 pb-safe">
        <p className="text-[13px] text-muted-foreground">
          Optional. Pick nothing and we choose for you.
        </p>
        <Button type="button" size="lg" className="cursor-pointer" onClick={plan}>
          {settings.days.length > 1 ? 'Plan my days' : 'Plan my day'}
        </Button>
      </div>
    </div>
  )
}
