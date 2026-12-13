import { cn } from '@/shared/lib/utils'

interface SegmentedProps<T extends string> {
  label: string
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  className?: string
}

/** Two to four options side by side, one of them chosen. Buttons with `aria-pressed`. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: SegmentedProps<T>) {
  return (
    <fieldset
      aria-label={label}
      className={cn(
        'grid min-w-0 auto-cols-fr grid-flow-col gap-1 rounded-control border border-control-border bg-panel p-[3px]',
        className,
      )}
    >
      {options.map((option) => {
        const on = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(option.value)}
            className={cn(
              'h-8 min-w-0 truncate rounded-segment px-1 text-[13px] transition-colors',
              'focus-visible:outline-2 focus-visible:outline-ring',
              on ? 'bg-raised text-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </fieldset>
  )
}
