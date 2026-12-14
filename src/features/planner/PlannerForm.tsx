import { CalendarDays, ChevronDown } from 'lucide-react'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { useArea } from '@/features/area'
import { usePois } from '@/features/pois'
import { formatDay, formatDayRange } from '@/shared/lib/time'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { DaySwitch } from '@/shared/ui/day-switch'
import { Input } from '@/shared/ui/input'
import { Segmented } from '@/shared/ui/segmented'
import { DiffersNote, PointFields, TimeField, TravelLimit } from './DayFields'
import { differs, resizeDays } from './days'
import { FieldError, FieldLabel, PickerInput, SettingCard, Stepper, WholeTripTag } from './fields'
import { InterestChips } from './InterestChips'
import { OwnSearches } from './OwnSearches'
import { RuleToggles } from './RuleToggles'
import { MAX_DAYS, type PlanSearch, planSearchSchema } from './search'
import { useDraft, useDraftDays, usePlanner } from './store'

const METHODS = [
  { value: 'heuristic', label: 'Fast' },
  { value: 'milp', label: 'Exact' },
  { value: 'auto', label: 'Auto' },
] as const

const MIN_ROUTES = 1
const MAX_ROUTES = 6

/** The fields behind "Advanced options" that can have a mistake. */
const ADVANCED = ['travelLimitMinutes', 'maxPois']

/** A value that is not right yet. */
interface Mistake {
  /** The setting it is in, and the id of its input. */
  field: string
  /** The day it is on, or null for a setting of the whole trip. */
  day: number | null
  message: string
}

function mistakesIn(draft: PlanSearch): Mistake[] {
  const { error } = planSearchSchema.safeParse(draft)
  return (error?.issues ?? []).map(({ path, message }) => ({
    field: String(path.at(-1)),
    day: path[0] === 'days' && typeof path[1] === 'number' ? path[1] : null,
    message,
  }))
}

interface PlannerFormProps {
  /** On to the places. The settings are valid, and already in the store. */
  onNext: () => void
  /** Show the map to pick the start or end point on, where the form covers it. */
  onPickOnMap?: () => void
}

/**
 * The first step: what the user wants from the trip. Picking places is the next one. The values are
 * the planner store's draft, so leaving for Explore and coming back finds the form as it was, and
 * the map can move its start and end points.
 *
 * With several days, a switcher picks whether the day settings below it edit all of them or
 * one. The settings that are always the whole trip's are tagged as such.
 */
export function PlannerForm({ onNext, onPickOnMap }: PlannerFormProps) {
  const area = useArea()
  const draft = useDraft()
  const updateDraft = usePlanner((s) => s.updateDraft)
  const resetDraft = usePlanner((s) => s.resetDraft)
  const { days, dates, day } = useDraftDays()
  const selectDay = usePlanner((s) => s.selectDraftDay)
  const multiDay = days.length > 1
  const [advanced, setAdvanced] = useState(false)

  // The places are a big download, needed here only to count the ones left out.
  const { data: pois } = usePois(Object.values(draft.interests).includes('never'))
  const leftOut = pois?.filter((poi) => poi.categories.some((c) => draft.interests[c] === 'never'))

  // A mistake shows once its field was left, or after "Next", which goes to it.
  const [left, setLeft] = useState<string[]>([])
  const [stoppedAt, setStoppedAt] = useState<Mistake | null>(null)
  const mistakes = mistakesIn(draft)
  const shown = stoppedAt ? mistakes : mistakes.filter(({ field }) => left.includes(field))
  const shownDay = day ?? shown.find((mistake) => mistake.day !== null)?.day
  const errorOf = (...fields: string[]) =>
    shown.find((m) => fields.includes(m.field) && (m.day === null || m.day === shownDay))?.message
  const leave = (field: string) => () => setLeft((fields) => [...new Set([...fields, field])])

  const form = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (stoppedAt) form.current?.querySelector<HTMLElement>(`#${stoppedAt.field}`)?.focus()
  }, [stoppedAt])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const inSight = mistakes.find((m) => m.day === null || m.day === day)
    const first = inSight ?? mistakes[0]
    if (!first) return onNext()
    setStoppedAt(first)
    if (ADVANCED.includes(first.field)) setAdvanced(true)
    // Days that are all the same have the same mistake, and show it together.
    const alike = !(['from', 'to', 'travelLimitMinutes'] as const).some((f) => differs(days, f))
    if (!inSight && !(day === null && alike)) selectDay(first.day)
  }

  const changeDayCount = (count: number) => {
    if (day !== null && day >= count) selectDay(null)
    updateDraft({ days: resizeDays(days, count) })
  }

  return (
    <form ref={form} onSubmit={submit} className="flex min-h-full flex-col" noValidate>
      <div className="flex flex-col gap-3 px-4 pt-1 pb-3">
        <section className="flex flex-col gap-1.5">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <div className="flex min-w-0 flex-col gap-1.5">
              <FieldLabel htmlFor="date">{multiDay ? 'Dates' : 'Date'}</FieldLabel>
              <PickerInput
                id="date"
                type="date"
                aria-label={multiDay ? 'First day' : undefined}
                icon={CalendarDays}
                display={
                  multiDay && dates[0]
                    ? formatDayRange(dates[0], dates.at(-1) as string)
                    : undefined
                }
                value={draft.date}
                onChange={(event) => updateDraft({ date: event.target.value })}
                onBlur={leave('date')}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <FieldLabel>Days</FieldLabel>
              <Stepper
                value={days.length}
                min={1}
                max={MAX_DAYS}
                onChange={changeDayCount}
                unit="days"
                className="bg-control"
              />
            </div>
          </div>
          <FieldError message={errorOf('date')} />
        </section>

        {multiDay && (
          <section className="flex flex-col gap-1.5">
            <DaySwitch dates={dates} value={day} onChange={selectDay} />
            <p className="text-[13px] text-muted-foreground">
              {day === null
                ? 'Changes here apply to every day.'
                : `Changes here apply to ${formatDay(dates[day] as string)} only.`}
            </p>
          </section>
        )}

        <section className="flex flex-col gap-1.5">
          <div className="grid grid-cols-2 gap-2">
            <TimeField field="from" label="Start" onBlur={leave('from')} />
            <TimeField field="to" label="End" onBlur={leave('to')} />
          </div>
          <FieldError message={errorOf('from', 'to')} />
        </section>

        <PointFields onPickOnMap={onPickOnMap} />

        <section className="flex flex-col gap-1.5" aria-labelledby="preferences-label">
          <FieldLabel id="preferences-label" note={multiDay && <WholeTripTag />}>
            Preferences
          </FieldLabel>
          <div className="flex flex-col divide-y divide-divider rounded-card border border-control-border bg-control">
            <div className="p-1">
              <RuleToggles value={draft} onChange={(rule, on) => updateDraft({ [rule]: on })} />
            </div>
            <div className="p-2.5">
              <InterestChips
                value={draft.interests}
                onChange={(interests) => updateDraft({ interests })}
                leftOut={leftOut?.length}
              />
            </div>
            {area.features.searches && (
              <div className="p-2.5">
                <OwnSearches
                  value={draft.searches}
                  onChange={(searches) => updateDraft({ searches })}
                />
              </div>
            )}
          </div>
        </section>

        <section className="flex flex-col border-t border-divider">
          <button
            type="button"
            aria-expanded={advanced}
            onClick={() => setAdvanced(!advanced)}
            className="flex h-10 items-center gap-2.5 text-sm text-secondary-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            Advanced options
            {/* Closed, the section would hide that the days differ. */}
            {!advanced && differs(days, 'travelLimitMinutes') && <DiffersNote />}
            <ChevronDown
              className={cn('ml-auto size-4 transition', advanced && 'rotate-180')}
              strokeWidth={1.8}
              aria-hidden
            />
          </button>
          {advanced && (
            <div className="flex flex-col gap-2">
              <TravelLimit onBlur={leave('travelLimitMinutes')} />
              <FieldError message={errorOf('travelLimitMinutes')} />

              <SettingCard className="gap-2">
                <span className="flex items-center gap-2 text-sm whitespace-nowrap">
                  Routes to compare
                  {multiDay && <WholeTripTag />}
                </span>
                <Stepper
                  value={draft.count}
                  min={MIN_ROUTES}
                  max={MAX_ROUTES}
                  onChange={(count) => updateDraft({ count })}
                  unit="routes"
                />
              </SettingCard>

              <SettingCard>
                <span className="flex items-center gap-2 text-sm whitespace-nowrap">
                  Solver
                  {multiDay && <WholeTripTag />}
                </span>
                <Segmented
                  label="Solver"
                  options={METHODS}
                  value={draft.method}
                  onChange={(method) => updateDraft({ method })}
                  className="w-[190px]"
                />
              </SettingCard>

              <SettingCard>
                <span className="flex items-center gap-2">
                  <label htmlFor="maxPois" className="text-sm">
                    Places to consider
                  </label>
                  {multiDay && <WholeTripTag />}
                </span>
                <Input
                  id="maxPois"
                  type="number"
                  min={1}
                  max={60}
                  className="h-9 w-20 border-transparent bg-transparent px-2 text-right text-sm text-secondary-foreground hover:border-control-border focus-visible:border-ring"
                  // Empty is not a number, which the schema says to fill in.
                  value={Number.isNaN(draft.maxPois) ? '' : draft.maxPois}
                  onChange={(event) => updateDraft({ maxPois: event.target.valueAsNumber })}
                  onBlur={leave('maxPois')}
                />
              </SettingCard>
              <FieldError message={errorOf('maxPois')} />
            </div>
          )}
        </section>
      </div>

      <div className="sticky bottom-0 mt-auto flex gap-2 border-t bg-panel px-4 pt-3 pb-safe">
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="cursor-pointer"
          onClick={() => {
            resetDraft()
            setLeft([])
            setStoppedAt(null)
          }}
        >
          Reset
        </Button>
        <Button type="submit" size="lg" className="flex-1 cursor-pointer">
          Next
        </Button>
      </div>
    </form>
  )
}
