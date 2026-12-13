import { Accessibility, Footprints, type LucideIcon, Shapes, Ticket, TramFront } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import type { PreferenceSettings } from './search'

export type Rule = 'transit' | 'wheelchair' | 'preferFree' | 'preferVariety'

interface RuleLook {
  label: string
  Icon: LucideIcon
}

/** `off` is for a rule that means something else when it is off. */
const RULES: (RuleLook & {
  rule: Rule
  off?: RuleLook
})[] = [
  {
    rule: 'transit',
    label: 'Transit',
    Icon: TramFront,
    off: { label: 'Walking', Icon: Footprints },
  },
  { rule: 'wheelchair', label: 'Accessible', Icon: Accessibility },
  { rule: 'preferFree', label: 'Free entry', Icon: Ticket },
  { rule: 'preferVariety', label: 'Variety', Icon: Shapes },
]

/** The name stays the rule's own, also where the label says what its being off means. */
function RuleToggle({
  name,
  label,
  Icon,
  on,
  onToggle,
}: RuleLook & { name: string; on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-label={name}
      aria-pressed={on}
      onClick={onToggle}
      className="group flex min-w-0 flex-col items-center gap-1 rounded-control py-1.5 focus-visible:outline-2 focus-visible:outline-ring"
    >
      <span
        className={cn(
          'grid size-8 place-items-center rounded-control border transition-colors',
          on
            ? 'border-primary bg-primary text-primary-foreground group-hover:bg-primary/85'
            : 'border-control-border bg-panel text-subtle group-hover:bg-accent group-hover:text-foreground',
        )}
      >
        <Icon className="size-4" strokeWidth={1.8} aria-hidden />
      </span>
      <span
        className={cn(
          'text-xs whitespace-nowrap',
          on ? 'text-foreground' : 'text-muted-foreground group-hover:text-foreground',
        )}
      >
        {label}
      </span>
    </button>
  )
}

interface RuleTogglesProps {
  value: Pick<PreferenceSettings, Rule>
  onChange: (rule: Rule, on: boolean) => void
}

/** The trip's yes-or-no preferences, each switched with one click. */
export function RuleToggles({ value, onChange }: RuleTogglesProps) {
  return (
    <div className="grid grid-cols-4">
      {RULES.map(({ rule, off, ...look }) => {
        const on = value[rule]
        return (
          <RuleToggle
            key={rule}
            {...(on ? look : (off ?? look))}
            name={look.label}
            on={on}
            onToggle={() => onChange(rule, !on)}
          />
        )
      })}
    </div>
  )
}
