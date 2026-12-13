import { zodResolver } from '@hookform/resolvers/zod'
import { CalendarDays, ChevronDown } from 'lucide-react'
import { useEffect } from 'react'
import { Controller, type FieldErrors, useController, useForm } from 'react-hook-form'
import { useArea } from '@/features/area'
import { usePois } from '@/features/pois'
import { formatDay, formatDayRange } from '@/shared/lib/time'
import { Button } from '@/shared/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/shared/ui/collapsible'
import { DaySwitch } from '@/shared/ui/day-switch'
import { Input } from '@/shared/ui/input'
import { Segmented } from '@/shared/ui/segmented'
import { DiffersNote, PointFields, TimeField, TravelLimit } from './DayFields'
import { differs, resizeDays, tripDates } from './days'
import { FieldError, FieldLabel, PickerInput, SettingCard, Stepper, WholeTripTag } from './fields'
import { InterestChips } from './InterestChips'
import { OwnSearches } from './OwnSearches'
import { RuleToggles } from './RuleToggles'
import { defaultSearch, MAX_DAYS, type PlanSearch, planFormSchema } from './search'
import { useDraft, useDraftDay, usePlanner } from './store'

const METHODS = [
  { value: 'heuristic', label: 'Fast' },
  { value: 'milp', label: 'Exact' },
  { value: 'auto', label: 'Auto' },
] as const

const MIN_ROUTES = 1
const MAX_ROUTES = 6

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/** The first day with a mistake, by index. */
function firstInvalidDay(errors: FieldErrors<PlanSearch>): number {
  return Array.isArray(errors.days) ? errors.days.findIndex(Boolean) : -1
}

interface PlannerFormProps {
  /** On to the places. The settings are valid, and already in the store. */
  onNext: () => void
  /** Show the map to pick the start or end point on, where the form covers it. */
  onPickOnMap?: () => void
}

/**
 * The first step: what the user wants from the trip. Picking places is the next one. Keeps its values in the planner store as they change,
 * so leaving for Explore and coming back finds the form exactly as it was.
 *
 * With several days, a switcher picks whether the day settings below it edit all of them or
 * one. The settings that are always the whole trip's are tagged as such.
 */
export function PlannerForm({ onNext, onPickOnMap }: PlannerFormProps) {
  const area = useArea()
  const draft = useDraft()
  const updateDraft = usePlanner((s) => s.updateDraft)
  const resetDraft = usePlanner((s) => s.resetDraft)
  const day = useDraftDay()
  const selectDay = usePlanner((s) => s.selectDraftDay)

  // The places are a big download, needed here only to count the ones left out.
  const { data: pois } = usePois(Object.values(draft.interests).includes('never'))
  const leftOut = pois?.filter((poi) => poi.categories.some((c) => draft.interests[c] === 'never'))

  const form = useForm<PlanSearch>({
    resolver: zodResolver(planFormSchema),
    defaultValues: draft,
    mode: 'onBlur',
  })
  const { register, control, handleSubmit, watch, setValue, getValues, formState } = form
  const errors = formState.errors
  const daysField = useController({ control, name: 'days' }).field
  const days = daysField.value
  const dates = tripDates({ date: watch('date'), days })
  const multiDay = days.length > 1
  const dayFields = { dates, days, day, onChange: daysField.onChange }
  const dayErrors = errors.days?.[day ?? Math.max(firstInvalidDay(errors), 0)]

  // Form -> store, on every change.
  useEffect(() => {
    const subscription = watch((values) => updateDraft(values as Partial<PlanSearch>))
    return () => subscription.unsubscribe()
  }, [watch, updateDraft])

  // Store -> form, for the start and end points, which the map sets.
  useEffect(() => {
    if (!same(getValues('days'), draft.days)) setValue('days', draft.days)
  }, [draft.days, getValues, setValue])

  const changeDayCount = (count: number) => {
    if (day !== null && day >= count) selectDay(null)
    daysField.onChange(resizeDays(days, count))
  }

  // Show the day a mistake is on, unless it is on every day or already showing.
  const showInvalidDay = (invalid: FieldErrors<PlanSearch>) => {
    const index = firstInvalidDay(invalid)
    if (index < 0) return
    const everyDay = !(['from', 'to', 'travelLimitMinutes'] as const).some((f) => differs(days, f))
    if (day === null ? !everyDay : !invalid.days?.[day]) selectDay(index)
  }

  return (
    <form
      onSubmit={handleSubmit(onNext, showInvalidDay)}
      className="flex min-h-full flex-col"
      noValidate
    >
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
                {...register('date')}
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
          <FieldError message={errors.date?.message} />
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
            <TimeField field="from" label="Start" onBlur={daysField.onBlur} {...dayFields} />
            <TimeField field="to" label="End" onBlur={daysField.onBlur} {...dayFields} />
          </div>
          <FieldError message={dayErrors?.from?.message ?? dayErrors?.to?.message} />
        </section>

        <PointFields {...dayFields} onPickOnMap={onPickOnMap} />

        <section className="flex flex-col gap-1.5" aria-labelledby="preferences-label">
          <FieldLabel id="preferences-label" note={multiDay && <WholeTripTag />}>
            Preferences
          </FieldLabel>
          <div className="flex flex-col divide-y divide-divider rounded-card border border-control-border bg-control">
            <div className="p-1">
              {/* Through the form: it writes all its values to the store, so it must not hold old ones. */}
              <RuleToggles value={draft} onChange={(rule, on) => setValue(rule, on)} />
            </div>
            <div className="p-2.5">
              <Controller
                control={control}
                name="interests"
                render={({ field }) => (
                  <InterestChips
                    value={field.value}
                    onChange={field.onChange}
                    leftOut={leftOut?.length}
                  />
                )}
              />
            </div>
            {area.features.searches && (
              <div className="p-2.5">
                <Controller
                  control={control}
                  name="searches"
                  render={({ field }) => (
                    <OwnSearches value={field.value} onChange={field.onChange} />
                  )}
                />
              </div>
            )}
          </div>
        </section>

        <Collapsible className="flex flex-col border-t border-divider">
          <CollapsibleTrigger className="group flex h-10 items-center gap-2.5 text-sm text-secondary-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
            Advanced options
            {/* Closed, the section would hide that the days differ. */}
            {differs(days, 'travelLimitMinutes') && (
              <span className="group-data-[state=open]:hidden">
                <DiffersNote />
              </span>
            )}
            <ChevronDown
              className="ml-auto size-4 transition group-data-[state=open]:rotate-180"
              strokeWidth={1.8}
              aria-hidden
            />
          </CollapsibleTrigger>
          <CollapsibleContent className="flex flex-col gap-2">
            <TravelLimit onBlur={daysField.onBlur} {...dayFields} />
            <FieldError message={dayErrors?.travelLimitMinutes?.message} />

            <SettingCard className="gap-2">
              <span className="flex items-center gap-2 text-sm whitespace-nowrap">
                Routes to compare
                {multiDay && <WholeTripTag />}
              </span>
              <Controller
                control={control}
                name="count"
                render={({ field }) => (
                  <Stepper
                    value={field.value}
                    min={MIN_ROUTES}
                    max={MAX_ROUTES}
                    onChange={field.onChange}
                    unit="routes"
                  />
                )}
              />
            </SettingCard>

            <SettingCard>
              <span className="flex items-center gap-2 text-sm whitespace-nowrap">
                Solver
                {multiDay && <WholeTripTag />}
              </span>
              <Controller
                control={control}
                name="method"
                render={({ field }) => (
                  <Segmented
                    label="Solver"
                    options={METHODS}
                    value={field.value}
                    onChange={field.onChange}
                    className="w-[190px]"
                  />
                )}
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
                {...register('maxPois', { valueAsNumber: true })}
              />
            </SettingCard>
            <FieldError message={errors.maxPois?.message} />
          </CollapsibleContent>
        </Collapsible>
      </div>

      <div className="sticky bottom-0 mt-auto flex gap-2 border-t bg-panel px-4 pt-3 pb-safe">
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="cursor-pointer"
          onClick={() => {
            resetDraft()
            form.reset(defaultSearch(area))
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
