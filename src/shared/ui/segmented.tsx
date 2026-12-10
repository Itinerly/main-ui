import { cn } from '@/shared/lib/utils'

const LOOKS = {
  /** A strong pick, e.g. how a list is sorted: the chosen option is filled. */
  solid: {
    group: 'gap-[3px] bg-sunken',
    option: 'h-[34px] font-medium',
    on: 'bg-primary text-primary-foreground',
    off: 'text-secondary-foreground hover:text-foreground',
  },
  /** A setting inside a card: the chosen option is raised. */
  inset: {
    group: 'gap-1 border border-control-border bg-panel',
    option: 'h-8',
    on: 'bg-raised text-foreground',
    off: 'text-muted-foreground hover:text-foreground',
  },
} as const

interface SegmentedProps<T extends string> {
  label: string
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  look?: keyof typeof LOOKS
  className?: string
}

/** Two to four options side by side, one of them chosen. Buttons with `aria-pressed`. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  look = 'solid',
  className,
}: SegmentedProps<T>) {
  const style = LOOKS[look]
  return (
    <fieldset
      aria-label={label}
      className={cn(
        'grid min-w-0 auto-cols-fr grid-flow-col rounded-control p-[3px]',
        style.group,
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
              'min-w-0 truncate rounded-segment px-1 text-[13px] transition-colors',
              'focus-visible:outline-2 focus-visible:outline-ring',
              style.option,
              on ? style.on : style.off,
            )}
          >
            {option.label}
          </button>
        )
      })}
    </fieldset>
  )
}
