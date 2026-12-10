import { zodResolver } from '@hookform/resolvers/zod'
import { CalendarDays, ChevronDown, Clock, type LucideIcon, MapPin } from 'lucide-react'
import { type ComponentProps, type ReactNode, useEffect, useId } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useArea } from '@/features/area'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/shared/ui/collapsible'
import { Input } from '@/shared/ui/input'
import { Segmented } from '@/shared/ui/segmented'
import { Switch } from '@/shared/ui/switch'
import { InterestChips } from './InterestChips'
import { defaultSearch, type PlanSearch, planFormSchema } from './search'
import { useDraft, usePlanner } from './store'

const METHODS = [
  { value: 'heuristic', label: 'Fast' },
  { value: 'milp', label: 'Exact' },
  { value: 'auto', label: 'Auto' },
] as const

const MIN_ROUTES = 1
const MAX_ROUTES = 6

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-xs text-destructive">{message}</p>
}

function FieldLabel({ children, htmlFor }: { children: string; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="text-[13px] text-muted-foreground">
      {children}
    </label>
  )
}

/**
 * A date or time field with the app's own icon. The browser's picker button is hidden (it
 * would crowd a narrow field), so a click anywhere on the field opens the picker instead.
 */
function PickerInput({ icon: Icon, ...props }: ComponentProps<'input'> & { icon: LucideIcon }) {
  return (
    <div className="relative">
      <Input
        {...props}
        onClick={(event) => {
          try {
            event.currentTarget.showPicker()
          } catch {
            // Not every browser can open it on demand; typing still works.
          }
        }}
        className="h-[50px] cursor-pointer pr-9 pl-3.5 [&::-webkit-calendar-picker-indicator]:hidden"
      />
      <Icon
        className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted-foreground"
        strokeWidth={1.8}
        aria-hidden
      />
    </div>
  )
}

/** A rounded setting row inside the form: a label on the left, its control on the right. */
function SettingCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-4 rounded-card border border-control-border bg-control px-4 py-3.5',
        className,
      )}
    >
      {children}
    </div>
  )
}

function RouteCount({ value, onChange }: { value: number; onChange: (count: number) => void }) {
  const step =
    'grid size-8 place-items-center rounded-segment bg-accent text-base text-foreground transition-colors hover:bg-raised disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-ring'
  return (
    <div className="flex items-center gap-1 rounded-control border border-control-border bg-panel p-[3px]">
      <button
        type="button"
        aria-label="Fewer routes"
        className={step}
        disabled={value <= MIN_ROUTES}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <output aria-live="polite" className="w-7 text-center text-[15px] font-medium">
        {value}
      </output>
      <button
        type="button"
        aria-label="More routes"
        className={step}
        disabled={value >= MAX_ROUTES}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  )
}

/** Where the day starts. The pin on the map moves it: drag it, or double-click the map. */
function StartPoint({ lat, lon }: { lat: number; lon: number }) {
  const area = useArea()
  const updateDraft = usePlanner((s) => s.updateDraft)
  const atCentre = lat === area.center.lat && lon === area.center.lon
  const labelId = useId()

  return (
    <section className="flex flex-col gap-2" aria-labelledby={labelId}>
      <span id={labelId} className="text-[13px] text-muted-foreground">
        Start point
      </span>
      <div className="flex h-[50px] items-center gap-3 rounded-control border border-control-border bg-control px-4 text-[15px]">
        <MapPin className="size-[18px] shrink-0 text-link" strokeWidth={1.8} aria-hidden />
        <span className="truncate">
          {atCentre ? 'City centre' : `${lat.toFixed(4)}, ${lon.toFixed(4)}`}
        </span>
        {!atCentre && (
          <button
            type="button"
            className="ml-auto shrink-0 text-[13px] font-medium text-link hover:text-foreground"
            onClick={() => updateDraft({ lat: area.center.lat, lon: area.center.lon })}
          >
            Back to the centre
          </button>
        )}
      </div>
    </section>
  )
}

/**
 * What the user wants from the day. Keeps its values in the planner store as they change,
 * so leaving for Explore and coming back finds the form exactly as it was.
 */
export function PlannerForm({ onSubmit }: { onSubmit: (search: PlanSearch) => void }) {
  const area = useArea()
  const draft = useDraft()
  const updateDraft = usePlanner((s) => s.updateDraft)
  const resetDraft = usePlanner((s) => s.resetDraft)

  const form = useForm<PlanSearch>({
    resolver: zodResolver(planFormSchema),
    defaultValues: draft,
    mode: 'onBlur',
  })
  const { register, control, handleSubmit, watch, setValue, formState } = form
  const errors = formState.errors
  const travelLimit = watch('travelLimitMinutes')

  // Form -> store, on every change.
  useEffect(() => {
    const subscription = watch((values) => updateDraft(values as Partial<PlanSearch>))
    return () => subscription.unsubscribe()
  }, [watch, updateDraft])

  // Store -> form, for the start point, which the map sets.
  useEffect(() => {
    setValue('lat', draft.lat)
    setValue('lon', draft.lon)
  }, [draft.lat, draft.lon, setValue])

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex min-h-full flex-col" noValidate>
      <div className="flex flex-col gap-[18px] px-[22px] pt-1.5 pb-[18px]">
        <StartPoint lat={draft.lat} lon={draft.lon} />

        <section className="flex flex-col gap-2">
          <div className="grid grid-cols-[1.45fr_1fr_1fr] gap-2.5">
            <div className="flex min-w-0 flex-col gap-2">
              <FieldLabel htmlFor="date">Date</FieldLabel>
              <PickerInput id="date" type="date" icon={CalendarDays} {...register('date')} />
            </div>
            <div className="flex min-w-0 flex-col gap-2">
              <FieldLabel htmlFor="from">Start</FieldLabel>
              <PickerInput
                id="from"
                type="time"
                aria-label="Start time"
                icon={Clock}
                {...register('from')}
              />
            </div>
            <div className="flex min-w-0 flex-col gap-2">
              <FieldLabel htmlFor="to">End</FieldLabel>
              <PickerInput
                id="to"
                type="time"
                aria-label="End time"
                icon={Clock}
                {...register('to')}
              />
            </div>
          </div>
          <FieldError
            message={errors.date?.message ?? errors.from?.message ?? errors.to?.message}
          />
        </section>

        <Controller
          control={control}
          name="interests"
          render={({ field }) => <InterestChips value={field.value} onChange={field.onChange} />}
        />

        <SettingCard>
          <div className="flex flex-col gap-[3px]">
            <label htmlFor="transit" className="text-[15px] font-medium">
              Public transport
            </label>
            <span className="text-[13px] text-muted-foreground">Tram, bus and walking</span>
          </div>
          <Controller
            control={control}
            name="transit"
            render={({ field }) => (
              <Switch id="transit" checked={field.value} onCheckedChange={field.onChange} />
            )}
          />
        </SettingCard>

        <Collapsible className="flex flex-col border-t border-divider">
          <CollapsibleTrigger className="group flex h-12 items-center justify-between text-sm text-secondary-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">
            Advanced options
            <ChevronDown
              className="size-4 transition group-data-[state=open]:rotate-180"
              strokeWidth={1.8}
              aria-hidden
            />
          </CollapsibleTrigger>
          <CollapsibleContent className="flex flex-col gap-2.5 pb-1">
            <SettingCard className="py-2 pr-2 pl-4">
              <span className="text-sm">Routes to compare</span>
              <Controller
                control={control}
                name="count"
                render={({ field }) => <RouteCount value={field.value} onChange={field.onChange} />}
              />
            </SettingCard>

            <div className="flex flex-col gap-2.5 rounded-card border border-control-border bg-control px-4 py-3.5">
              <span className="text-sm">Solver</span>
              <Controller
                control={control}
                name="method"
                render={({ field }) => (
                  <Segmented
                    label="Solver"
                    look="inset"
                    options={METHODS}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            </div>

            <SettingCard className="py-2 pr-2 pl-4">
              <label htmlFor="maxPois" className="text-sm">
                Places to consider
              </label>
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

            <SettingCard className="py-2 pr-2 pl-4">
              <label htmlFor="travelLimitMinutes" className="text-sm">
                Max travel<span className="sr-only"> in minutes</span>
              </label>
              <div className="flex items-center gap-1 text-sm text-secondary-foreground">
                <Input
                  id="travelLimitMinutes"
                  type="number"
                  min={1}
                  placeholder="No limit"
                  className="h-9 w-24 border-transparent bg-transparent px-2 text-right text-sm text-secondary-foreground placeholder:text-secondary-foreground hover:border-control-border focus-visible:border-ring"
                  {...register('travelLimitMinutes', {
                    setValueAs: (v) => (v === '' || v == null ? undefined : Number(v)),
                  })}
                />
                {travelLimit !== undefined && <span aria-hidden>min</span>}
              </div>
            </SettingCard>
            <FieldError message={errors.travelLimitMinutes?.message} />
          </CollapsibleContent>
        </Collapsible>
      </div>

      <div className="sticky bottom-0 mt-auto flex gap-2.5 border-t bg-panel px-[22px] pt-4 pb-5">
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={() => {
            resetDraft()
            form.reset(defaultSearch(area))
          }}
        >
          Reset
        </Button>
        <Button type="submit" size="lg" className="flex-1">
          Plan my day
        </Button>
      </div>
    </form>
  )
}
