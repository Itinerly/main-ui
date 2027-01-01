import { cn } from '@/shared/lib/utils'

/** A pill with one choice picked, for two to four options. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  /** Null while nothing is picked. */
  value: T | null
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  return (
    <fieldset className="m-0 flex min-w-0 gap-1 rounded-chip border-0 bg-surface p-1">
      <legend className="sr-only">{label}</legend>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            'min-h-tap flex-1 rounded-chip text-[15px] font-semibold',
            option.value === value ? 'bg-ink text-on-ink' : 'text-ink',
          )}
        >
          {option.label}
        </button>
      ))}
    </fieldset>
  )
}
