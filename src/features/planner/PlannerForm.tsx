import { zodResolver } from '@hookform/resolvers/zod'
import { ChevronDown, LocateFixed } from 'lucide-react'
import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useCity } from '@/features/city'
import { CATEGORIES, CATEGORY_ORDER } from '@/features/pois'
import { Button } from '@/shared/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/shared/ui/collapsible'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { Switch } from '@/shared/ui/switch'
import { Toggle } from '@/shared/ui/toggle'
import { defaultSearch, type PlanSearch, planSearchSchema } from './search'
import { useDraft, usePlanner } from './store'

const METHODS = {
  heuristic: 'Fast (heuristic)',
  milp: 'Exact (slower)',
  auto: 'Let the solver choose',
} as const

const INTEREST_OPTIONS = CATEGORY_ORDER.filter((c) => c !== 'other')

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-xs text-destructive">{message}</p>
}

function SectionLabel({ children, htmlFor }: { children: string; htmlFor?: string }) {
  return (
    <Label
      htmlFor={htmlFor}
      className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground"
    >
      {children}
    </Label>
  )
}

/**
 * What the user wants from the day. Keeps its values in the planner store as they change,
 * so leaving for Explore and coming back finds the form exactly as it was.
 */
export function PlannerForm({ onSubmit }: { onSubmit: (search: PlanSearch) => void }) {
  const city = useCity()
  const draft = useDraft()
  const updateDraft = usePlanner((s) => s.updateDraft)
  const resetDraft = usePlanner((s) => s.resetDraft)

  const form = useForm<PlanSearch>({
    resolver: zodResolver(planSearchSchema),
    defaultValues: draft,
    mode: 'onBlur',
  })
  const { register, control, handleSubmit, watch, setValue, formState } = form
  const errors = formState.errors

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

  const atCentre = draft.lat === city.center.lat && draft.lon === city.center.lon

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex min-h-full flex-col" noValidate>
      <div className="flex flex-col gap-6 p-5">
        <header className="flex flex-col gap-1">
          <h1 className="text-xl">Plan your day</h1>
          <p className="text-muted-foreground">
            in {city.name}. Tell us what you like and we will suggest a few routes.
          </p>
        </header>

        <section className="flex flex-col gap-2">
          <SectionLabel>Start point</SectionLabel>
          <p className="flex items-center gap-2">
            <LocateFixed className="size-4 text-primary" aria-hidden />
            <span>
              {atCentre ? 'City centre' : `${draft.lat.toFixed(4)}, ${draft.lon.toFixed(4)}`}
            </span>
          </p>
          <p className="text-xs text-muted-foreground">
            Click the map or drag the pin to move it.
            {!atCentre && (
              <>
                {' '}
                <button
                  type="button"
                  className="font-medium text-primary hover:underline"
                  onClick={() => updateDraft({ lat: city.center.lat, lon: city.center.lon })}
                >
                  Back to the centre
                </button>
              </>
            )}
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <SectionLabel htmlFor="date">When</SectionLabel>
          <div className="grid grid-cols-[1.4fr_1fr_1fr] gap-2">
            <Input id="date" type="date" aria-label="Date" {...register('date')} />
            <Input type="time" aria-label="Start time" {...register('from')} />
            <Input type="time" aria-label="End time" {...register('to')} />
          </div>
          <FieldError
            message={errors.date?.message ?? errors.from?.message ?? errors.to?.message}
          />
        </section>

        <section className="flex flex-col gap-2">
          <SectionLabel>What do you like?</SectionLabel>
          <p className="text-xs text-muted-foreground">
            Leave empty to consider every kind of place.
          </p>
          <Controller
            control={control}
            name="interests"
            render={({ field }) => (
              <div className="flex flex-wrap gap-1.5">
                {INTEREST_OPTIONS.map((category) => {
                  const { label, Icon, color } = CATEGORIES[category]
                  const on = field.value.includes(category)
                  return (
                    <Toggle
                      key={category}
                      size="sm"
                      variant="outline"
                      pressed={on}
                      onPressedChange={(pressed) =>
                        field.onChange(
                          pressed
                            ? [...field.value, category]
                            : field.value.filter((c) => c !== category),
                        )
                      }
                      className="rounded-full data-[state=on]:border-primary data-[state=on]:bg-accent data-[state=on]:text-accent-foreground"
                    >
                      <Icon style={{ color }} aria-hidden />
                      {label}
                    </Toggle>
                  )
                })}
              </div>
            )}
          />
        </section>

        <section className="flex items-center justify-between gap-4">
          <div className="flex flex-col">
            <Label htmlFor="transit">Use public transport</Label>
            <span className="text-xs text-muted-foreground">Off means walking only.</span>
          </div>
          <Controller
            control={control}
            name="transit"
            render={({ field }) => (
              <Switch id="transit" checked={field.value} onCheckedChange={field.onChange} />
            )}
          />
        </section>

        <section className="flex items-center justify-between gap-4">
          <Label htmlFor="count">Routes to compare</Label>
          <Controller
            control={control}
            name="count"
            render={({ field }) => (
              <Select value={String(field.value)} onValueChange={(v) => field.onChange(Number(v))}>
                <SelectTrigger id="count" className="w-20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </section>

        <Collapsible className="flex flex-col gap-4">
          <CollapsibleTrigger className="group flex items-center gap-1 self-start font-medium text-primary">
            Advanced
            <ChevronDown
              className="size-4 transition group-data-[state=open]:rotate-180"
              aria-hidden
            />
          </CollapsibleTrigger>
          <CollapsibleContent className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="method">Solver</Label>
              <Controller
                control={control}
                name="method"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="method" className="w-48">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(METHODS).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="maxPois">Places to consider</Label>
              <Input
                id="maxPois"
                type="number"
                min={1}
                max={60}
                className="w-20"
                {...register('maxPois', { valueAsNumber: true })}
              />
            </div>
            <FieldError message={errors.maxPois?.message} />
            <div className="flex items-center justify-between gap-4">
              <div className="flex flex-col">
                <Label htmlFor="travelLimitMinutes">Max travel (min)</Label>
                <span className="text-xs text-muted-foreground">Empty for no limit.</span>
              </div>
              <Input
                id="travelLimitMinutes"
                type="number"
                min={1}
                className="w-20"
                {...register('travelLimitMinutes', {
                  setValueAs: (v) => (v === '' || v == null ? undefined : Number(v)),
                })}
              />
            </div>
            <FieldError message={errors.travelLimitMinutes?.message} />
          </CollapsibleContent>
        </Collapsible>
      </div>

      <div className="sticky bottom-0 mt-auto flex items-center gap-2 border-t bg-background/95 p-4 backdrop-blur">
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            resetDraft()
            form.reset(defaultSearch(city))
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
