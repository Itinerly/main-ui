import { Ban, ChevronLeft, type LucideIcon, Pin } from 'lucide-react'
import { useId, useMemo, useRef, useState } from 'react'
import type { Poi } from '@/api'
import {
  byPopularity,
  CATEGORIES,
  findByName,
  poiName,
  primaryCategory,
  usePois,
} from '@/features/pois'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Notice } from '@/shared/ui/notice'
import { SearchInput } from '@/shared/ui/search-input'
import { PickedPlace } from './PickedPlace'
import {
  conflictTitle,
  mustVisitConflicts,
  placeName,
  placesPicked,
  ruledOut,
  usePlacePicks,
} from './places'
import { type PlacePick, type PlanSearch, planFormSchema } from './search'

const PICKS: { pick: PlacePick; label: string; short: string; Icon: LucideIcon }[] = [
  { pick: 'must', label: 'Must visit', short: 'Must', Icon: Pin },
  { pick: 'never', label: 'Never visit', short: 'Never', Icon: Ban },
]

/** Enough to find a place by name, few enough to keep the picked ones in sight. */
const MAX_RESULTS = 5

interface ResultProps {
  poi: Poi
  picked: PlacePick | undefined
  /** Why the preferences leave the place out, so that it cannot be a must-visit. */
  reason: string | null
  onPick: (pick: PlacePick | null) => void
}

/** A found place with its two buttons. Pressing the chosen one again takes it back. */
function Result({ poi, picked, reason, onPick }: ResultProps) {
  const name = poiName(poi)
  return (
    <li className="flex items-center gap-3 py-2 pr-2 pl-3.5">
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="line-clamp-2 text-sm leading-[1.3]">{name}</span>
        <span className={cn('text-xs', reason ? 'text-warning' : 'text-muted-foreground')}>
          {reason ?? CATEGORIES[primaryCategory(poi.categories)].label}
        </span>
      </span>
      <span className="flex shrink-0 gap-1.5">
        {PICKS.map(({ pick, label, short, Icon }) => {
          const on = picked === pick
          return (
            <Button
              key={pick}
              type="button"
              size="sm"
              variant={on ? 'default' : 'outline'}
              aria-label={`${label}: ${name}`}
              aria-pressed={on}
              disabled={pick === 'must' && !on && reason !== null}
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

interface PickedListProps {
  pick: PlacePick
  label: string
  Icon: LucideIcon
  ids: string[]
  nameOf: (id: string) => string
  conflicts: Record<string, string>
  onRemove: (id: string) => void
}

function PickedList({ pick, label, Icon, ids, nameOf, conflicts, onRemove }: PickedListProps) {
  const labelId = useId()
  return (
    <section className="flex flex-col gap-1.5">
      <h2
        id={labelId}
        className="flex items-center gap-1.5 text-[13px] font-normal text-muted-foreground"
      >
        <Icon className="size-3.5 text-link" strokeWidth={1.8} aria-hidden />
        {label}
      </h2>
      {ids.length === 0 ? (
        <p className="rounded-card border border-dashed border-control-border px-3.5 py-2.5 text-[13px] text-subtle">
          No places yet
        </p>
      ) : (
        <ul
          aria-labelledby={labelId}
          className="flex flex-col divide-y divide-divider rounded-card border border-control-border bg-control"
        >
          {ids.map((id) => (
            <PickedPlace
              key={id}
              pick={pick}
              name={nameOf(id)}
              note={conflicts[id]}
              problem
              onRemove={() => onRemove(id)}
            />
          ))}
        </ul>
      )}
    </section>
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
  const ranked = useMemo(() => byPopularity(pois ?? []), [pois])
  const found = useMemo(() => findByName(ranked, typed), [ranked, typed])

  const conflicts = mustVisitConflicts(settings, pois)
  const conflictCount = Object.keys(conflicts).length
  const nameOf = (id: string) => (pois ? placeName(id, pois) : error ? 'Unknown place' : 'Loading…')

  // The place moves to its list below, and the search is ready for the next one.
  const pickFound = (id: string, next: PlacePick | null) => {
    pick(id, next)
    setTyped('')
    input.current?.focus()
  }

  // The form checks its settings before this step, but the browser's history can skip it.
  const plan = () => {
    const checked = planFormSchema.safeParse(settings)
    if (checked.success) onPlan(checked.data)
    else onBack()
  }

  return (
    <div className="flex min-h-full flex-col">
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

        <section className="flex flex-col gap-1.5">
          <SearchInput
            ref={input}
            aria-label="Search places"
            placeholder="Search places"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
          />

          {error && (
            <Notice
              tone="error"
              title="Could not load places"
              action={
                <button
                  type="button"
                  className="font-medium text-link hover:text-foreground"
                  onClick={() => refetch()}
                >
                  Try again
                </button>
              }
            >
              {error.message}
            </Notice>
          )}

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
                  reason={ruledOut(poi, settings)}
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

        {PICKS.map(({ pick: kind, label, Icon }) => (
          <PickedList
            key={kind}
            pick={kind}
            label={label}
            Icon={Icon}
            ids={placesPicked(settings.places, kind)}
            nameOf={nameOf}
            conflicts={conflicts}
            onRemove={(id) => pick(id, null)}
          />
        ))}
      </div>

      <div className="sticky bottom-0 mt-auto flex flex-col gap-2.5 border-t bg-panel px-4 pt-3 pb-safe">
        {/* The backend refuses a must-visit place that the preferences leave out, so fix it first. */}
        {conflictCount > 0 ? (
          <p role="alert" className="text-[13px] text-destructive">
            {conflictTitle(conflictCount)}. Remove {conflictCount === 1 ? 'it' : 'them'}, or go back
            and change your preferences.
          </p>
        ) : (
          <p className="text-[13px] text-muted-foreground">
            Optional. Pick nothing and we choose for you.
          </p>
        )}
        <Button
          type="button"
          size="lg"
          className="cursor-pointer"
          disabled={conflictCount > 0}
          onClick={plan}
        >
          {settings.days.length > 1 ? 'Plan my days' : 'Plan my day'}
        </Button>
      </div>
    </div>
  )
}
