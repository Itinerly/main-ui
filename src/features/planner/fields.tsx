import type { LucideIcon } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'
import { Input } from '@/shared/ui/input'

/** The form's building blocks, shared by the trip's settings and each day's. */

export function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-xs text-destructive">{message}</p>
}

/** A field's name, with room on the right for a note about it. */
export function FieldLabel({
  children,
  htmlFor,
  id,
  note,
}: {
  children: string
  htmlFor?: string
  id?: string
  note?: ReactNode
}) {
  const Name = htmlFor ? 'label' : 'span'
  return (
    <div className="flex items-baseline justify-between gap-2 text-[13px] whitespace-nowrap">
      <Name id={id} htmlFor={htmlFor} className="text-muted-foreground">
        {children}
      </Name>
      {note}
    </div>
  )
}

/** Marks a setting that cannot change from day to day, on a form that edits days. */
export function WholeTripTag() {
  return (
    <span className="rounded-badge bg-badge px-1.5 py-0.5 text-[11px] font-normal whitespace-nowrap text-muted-foreground">
      Whole trip
    </span>
  )
}

/**
 * A date or time field with the app's own icon. The browser's picker button is hidden (it
 * would crowd a narrow field), so a click anywhere on the field opens the picker instead.
 * `display` is shown in place of the value until the field is focused.
 */
export function PickerInput({
  icon: Icon,
  display,
  className,
  ...props
}: ComponentProps<'input'> & { icon: LucideIcon; display?: string }) {
  return (
    <div className="relative min-w-0">
      <Input
        {...props}
        onClick={(event) => {
          try {
            event.currentTarget.showPicker()
          } catch {
            // Not every browser can open it on demand; typing still works.
          }
        }}
        className={cn(
          // Safari on iPhones adds the padding to the size of a field in its native look, so that
          // it runs over the next one.
          'flex appearance-none items-center',
          'peer cursor-pointer transition-[box-shadow] pr-9 pl-3.5 [&::-webkit-calendar-picker-indicator]:hidden',
          display && 'not-focus:text-transparent',
          className,
        )}
      />
      {display && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-9 left-3.5 flex items-center text-[15px] peer-focus:hidden"
        >
          <span className="truncate">{display}</span>
        </span>
      )}
      <Icon
        className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted-foreground"
        strokeWidth={1.8}
        aria-hidden
      />
    </div>
  )
}

/** A rounded setting row inside the form: a label on the left, its control on the right. */
export function SettingCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-4 rounded-card border border-control-border bg-control py-1 pr-1 pl-3.5',
        className,
      )}
    >
      {children}
    </div>
  )
}

interface StepperProps {
  value: number
  min: number
  max: number
  onChange: (value: number) => void
  /** Shown in place of the value, when that is not one plain number. */
  display?: string
  /** What is counted, e.g. "routes": the buttons are read as "Fewer routes", "More routes". */
  unit: string
  className?: string
}

export function Stepper({ value, display, min, max, onChange, unit, className }: StepperProps) {
  // On phones a finger gets 44px, reaching past the button's own edge.
  const step =
    'relative grid size-8 place-items-center rounded-segment bg-accent text-base text-foreground transition-colors hover:bg-raised disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-ring max-md:after:absolute max-md:after:-inset-1.5'
  return (
    <div
      className={cn(
        'flex items-center gap-1 rounded-control border border-control-border bg-panel p-[3px]',
        className,
      )}
    >
      <button
        type="button"
        aria-label={`Fewer ${unit}`}
        className={step}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <output aria-live="polite" className="min-w-7 text-center text-[15px] font-medium">
        {display ?? value}
      </output>
      <button
        type="button"
        aria-label={`More ${unit}`}
        className={step}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  )
}
