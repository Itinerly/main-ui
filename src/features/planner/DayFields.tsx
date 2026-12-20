import { Clock, Flag, LocateFixed, MapPin, Plus, Trash2 } from 'lucide-react'
import { type ReactNode, useId } from 'react'
import { useArea } from '@/features/area'
import { formatWeekday } from '@/shared/lib/time'
import { cn } from '@/shared/lib/utils'
import { Input } from '@/shared/ui/input'
import { type DayField, type DayPoint, differs, groupDays, movePoint, pointOf } from './days'
import { FieldLabel, PickerInput, SettingCard } from './fields'
import type { DaySettings } from './search'
import { useDraftDays, usePlanner } from './store'

/**
 * The settings each day has of its own. Every field here edits the picked day, or every day at
 * once while none is, and says so when the days do not all have the same value.
 */

export function DiffersNote() {
  return <span className="text-xs text-warning">Differs</span>
}

/** "10:00 Fri, Sun · 12:00 Sat": what each day has, under a field that stands for all of them. */
function DayValues({
  id,
  field,
  show,
}: {
  id: string
  field: DayField
  show: (settings: DaySettings) => string
}) {
  const { days, dates } = useDraftDays()
  const values = groupDays(days, field).map(
    (group) =>
      `${show(group.settings)} ${group.days.map((i) => formatWeekday(dates[i] as string)).join(', ')}`,
  )
  return (
    <span id={id} className="text-xs text-warning">
      {values.join(' · ')}
    </span>
  )
}

export function TimeField({
  field,
  label,
  onBlur,
}: {
  field: 'from' | 'to'
  label: string
  onBlur: () => void
}) {
  const { days, day, edit } = useDraftDays()
  const valuesId = useId()
  const varied = differs(days, field)
  const mixed = varied && day === null
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <FieldLabel htmlFor={field} note={varied && <DiffersNote />}>
        {label}
      </FieldLabel>
      <PickerInput
        id={field}
        type="time"
        aria-label={`${label} time`}
        aria-describedby={mixed ? valuesId : undefined}
        icon={Clock}
        display={mixed ? 'Varies' : undefined}
        className={cn(varied && 'border-warning')}
        value={mixed ? '' : (days[day ?? 0]?.[field] ?? '')}
        onChange={(event) => edit({ [field]: event.target.value })}
        onBlur={onBlur}
      />
      {mixed && <DayValues id={valuesId} field={field} show={(d) => d[field] || 'Not set'} />}
    </div>
  )
}

interface PointFieldsProps {
  /** Show the map to pick a point on, where the form covers it. */
  onPickOnMap?: () => void
}

const POINTS = {
  start: { label: 'Start point', icon: MapPin },
  end: { label: 'End point', icon: Flag },
} as const

/**
 * Where the day starts or ends. Clicking the field makes it the one a double-click on the map
 * moves; its pin can be dragged too. Where the form covers the map, it shows the map as well
 * (`onPickOnMap`). An end with no place yet shows the start's.
 */
function PointField({
  point,
  only = false,
  beside,
  onPickOnMap,
}: PointFieldsProps & {
  point: DayPoint
  /** It is the only point shown, so there is no other to tell it apart from as the active one. */
  only?: boolean
  beside?: ReactNode
}) {
  const { center } = useArea()
  const { days, day, edit } = useDraftDays()
  const active = usePlanner((s) => s.draftPoint === point)
  const selectPoint = usePlanner((s) => s.selectDraftPoint)
  const openEnd = usePlanner((s) => s.openDraftEnd)
  const labelId = useId()
  const valueId = useId()
  const valuesId = useId()
  const varied = differs(days, point)
  const mixed = varied && day === null
  const shown = days[day ?? 0] as DaySettings
  const unset = !mixed && pointOf(shown, point) === null
  const position = pointOf(shown, point) ?? shown
  // An end that is not set is at the start, which can itself differ between the days.
  const variedPlace = mixed || (unset && day === null && differs(days, 'start'))
  const atCentre = (p: { lat: number; lon: number }) => p.lat === center.lat && p.lon === center.lon
  const { label, icon: Icon } = POINTS[point]
  const moveHint = onPickOnMap ? 'Tap to pick on the map' : 'Double-click the map to move it'
  const hint = active ? moveHint : unset ? 'Same as the start' : null

  // The way back to where the point is by default; none when it is already there.
  const reset =
    point === 'end'
      ? {
          label: 'Remove the end point',
          Icon: Trash2,
          onClick: () => {
            edit({ end: undefined })
            openEnd(false)
          },
        }
      : (variedPlace || !atCentre(position)) && {
          label: 'Back to the centre',
          Icon: LocateFixed,
          onClick: () => {
            edit(movePoint('start', center))
            selectPoint('start')
          },
        }

  return (
    <section className="flex flex-col gap-1.5" aria-labelledby={labelId}>
      <FieldLabel
        id={labelId}
        note={
          <span className="flex gap-2.5">
            {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
            {varied && <DiffersNote />}
          </span>
        }
      >
        {label}
      </FieldLabel>
      <div className="flex gap-2">
        <div
          className={cn(
            'flex h-10 min-w-0 flex-1 items-center rounded-control border border-control-border bg-control text-[15px] transition-colors',
            active && !only && 'border-link',
            varied && 'border-warning',
          )}
        >
          <button
            type="button"
            aria-labelledby={`${labelId} ${valueId}`}
            aria-describedby={mixed ? valuesId : undefined}
            aria-pressed={only ? undefined : active}
            onClick={() => {
              selectPoint(point)
              onPickOnMap?.()
            }}
            className="flex h-full min-w-0 flex-1 items-center gap-2.5 rounded-control px-3.5 text-left focus-visible:outline-2 focus-visible:outline-ring"
          >
            <Icon className="size-[18px] shrink-0 text-link" strokeWidth={1.8} aria-hidden />
            <span id={valueId} className={cn('truncate', unset && 'text-muted-foreground')}>
              {variedPlace
                ? 'Varies'
                : atCentre(position)
                  ? 'City centre'
                  : `${position.lat.toFixed(4)}, ${position.lon.toFixed(4)}`}
            </span>
          </button>
          {reset && (
            <button
              type="button"
              aria-label={reset.label}
              title={reset.label}
              onClick={reset.onClick}
              className="mr-[3px] grid size-8 shrink-0 place-items-center rounded-control text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              <reset.Icon className="size-[18px]" strokeWidth={1.8} aria-hidden />
            </button>
          )}
        </div>
        {beside}
      </div>
      {mixed && (
        <DayValues
          id={valuesId}
          field={point}
          show={(d) => {
            const p = pointOf(d, point)
            return p === null ? 'Start point' : atCentre(p) ? 'City centre' : 'Point on the map'
          }}
        />
      )}
    </section>
  )
}

/**
 * The start, and the end once there is one. Most days end where they start, so the end is hidden
 * until the user adds it; adding it alone changes nothing in the plan, and removing it puts the
 * end back at the start.
 */
export function PointFields({ onPickOnMap }: PointFieldsProps) {
  const { days, day } = useDraftDays()
  const open = usePlanner((s) => s.draftEndOpen || s.draftPoint === 'end')
  const openEnd = usePlanner((s) => s.openDraftEnd)
  const showEnd = open || days.some((d, i) => (day === null || i === day) && d.end)
  return (
    <>
      <PointField
        point="start"
        onPickOnMap={onPickOnMap}
        only={!showEnd}
        beside={
          !showEnd && (
            <button
              type="button"
              aria-label="Add an end point"
              title="Add an end point"
              onClick={() => openEnd(true)}
              className="grid size-10 shrink-0 place-items-center rounded-control border border-control-border bg-control text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              <span className="relative">
                <Flag className="size-[18px]" strokeWidth={1.8} aria-hidden />
                <Plus
                  className="absolute -right-2 -bottom-1.5 size-3"
                  strokeWidth={2.5}
                  aria-hidden
                />
              </span>
            </button>
          )
        }
      />
      {showEnd && <PointField point="end" onPickOnMap={onPickOnMap} />}
    </>
  )
}

export function TravelLimit({ onBlur }: { onBlur: () => void }) {
  const { days, day, edit } = useDraftDays()
  const valuesId = useId()
  const varied = differs(days, 'travelLimitMinutes')
  const mixed = varied && day === null
  const limit = mixed ? undefined : days[day ?? 0]?.travelLimitMinutes
  return (
    <div className="flex flex-col gap-1.5">
      <SettingCard className={cn(varied && 'border-warning')}>
        <div className="flex items-baseline gap-2.5">
          <label htmlFor="travelLimitMinutes" className="text-sm">
            Max travel<span className="sr-only"> in minutes</span>
          </label>
          {varied && <DiffersNote />}
        </div>
        <div className="flex items-center gap-1 text-sm text-secondary-foreground">
          <Input
            id="travelLimitMinutes"
            type="number"
            min={1}
            placeholder={mixed ? 'Varies' : 'No limit'}
            aria-describedby={mixed ? valuesId : undefined}
            className="h-9 w-24 border-transparent bg-transparent px-2 text-right text-sm text-secondary-foreground placeholder:text-secondary-foreground hover:border-control-border focus-visible:border-ring"
            value={limit ?? ''}
            onChange={({ target: { value } }) =>
              edit({ travelLimitMinutes: value === '' ? undefined : Number(value) })
            }
            onBlur={onBlur}
          />
          {limit !== undefined && <span aria-hidden>min</span>}
        </div>
      </SettingCard>
      {mixed && (
        <DayValues
          id={valuesId}
          field="travelLimitMinutes"
          show={(d) => (d.travelLimitMinutes ? `${d.travelLimitMinutes} min` : 'No limit')}
        />
      )}
    </div>
  )
}
