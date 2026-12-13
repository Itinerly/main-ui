import { Ban, Frown } from 'lucide-react'
import type { ReactNode } from 'react'
import type { PoiCategory } from '@/api'
import { CATEGORIES, CATEGORY_ORDER } from '@/features/pois'
import { cn } from '@/shared/lib/utils'
import type { InterestLevel, Interests } from './search'

type Level = InterestLevel | 'neutral'

const OPTIONS = CATEGORY_ORDER.filter((c) => c !== 'other')
const NEXT: Record<Level, Level> = {
  neutral: 'love',
  love: 'hate',
  hate: 'never',
  never: 'neutral',
}
const SPOKEN: Record<Level, string> = {
  neutral: 'neutral',
  love: 'loved',
  hate: 'avoided',
  never: 'never visited',
}

const LOOK: Record<Level, string> = {
  neutral: 'border-control-border bg-panel text-secondary-foreground hover:bg-accent',
  love: 'border-primary bg-primary font-medium text-primary-foreground',
  hate: 'border-control bg-avoid text-subtle',
  never: 'border-dashed border-edge text-muted-foreground line-through hover:bg-accent',
}

function Heart() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" />
    </svg>
  )
}

const ICON: Record<InterestLevel, () => ReactNode> = {
  love: Heart,
  hate: () => <Frown className="size-[13px]" aria-hidden />,
  never: () => <Ban className="size-[13px]" aria-hidden />,
}

/** "2 loved · 1 avoided · 1 never", or null when every kind is neutral. */
export function interestSummary(interests: Interests): string | null {
  const levels = Object.values(interests)
  const count = (level: InterestLevel) => levels.filter((l) => l === level).length
  const counts = { loved: count('love'), avoided: count('hate'), never: count('never') }
  const parts = Object.entries(counts).flatMap(([word, n]) => (n > 0 ? `${n} ${word}` : []))
  return parts.length > 0 ? parts.join(' · ') : null
}

interface InterestChipsProps {
  value: Interests
  onChange: (next: Interests) => void
  /** How many places the kinds set to never leave out. */
  leftOut?: number
}

/**
 * One chip per kind of place. A click moves it neutral → loved → avoided → never → neutral. Loved
 * kinds count for more and avoided ones for less; only `never` leaves places out.
 */
export function InterestChips({ value, onChange, leftOut }: InterestChipsProps) {
  const summary = interestSummary(value)

  const cycle = (category: PoiCategory) => {
    const next = NEXT[value[category] ?? 'neutral']
    const { [category]: _old, ...rest } = value
    onChange(next === 'neutral' ? rest : { ...rest, [category]: next })
  }

  return (
    <section className="flex flex-col gap-1.5" aria-labelledby="interests-label">
      <div className="flex items-baseline justify-between text-[13px]">
        <h2 id="interests-label" className="font-normal text-muted-foreground">
          Interests
        </h2>
        {summary && (
          <button
            type="button"
            onClick={() => onChange({})}
            className="font-medium text-link hover:text-foreground"
          >
            {summary} · Reset
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-1">
        {OPTIONS.map((category) => {
          const level = value[category] ?? 'neutral'
          const { label } = CATEGORIES[category]
          const Icon = level === 'neutral' ? null : ICON[level]
          return (
            <button
              key={category}
              type="button"
              aria-label={`${label}, ${SPOKEN[level]}. Click to change.`}
              onClick={() => cycle(category)}
              className={cn(
                'inline-flex h-7 max-md:h-9 flex-[1_0_auto] items-center justify-center gap-1.5 rounded-control border px-2 text-[13px] transition-colors',
                'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring',
                LOOK[level],
              )}
            >
              {/* Every chip keeps the icon's width, so changing one never reflows the rows. */}
              {Icon && <Icon />}
              <span className={Icon ? undefined : 'px-[9.5px]'}>{label}</span>
            </button>
          )
        })}
      </div>
      <p className="text-xs text-muted-foreground">
        {Object.values(value).includes('never') && leftOut !== undefined
          ? `${leftOut.toLocaleString('en-GB')} ${leftOut === 1 ? 'place' : 'places'} left out, also when another kind fits.`
          : 'Each click changes it: loved, avoided, never.'}
      </p>
    </section>
  )
}
