import type { PoiCategory } from '@/api'
import { CATEGORIES, CATEGORY_ORDER } from '@/features/pois'
import { cn } from '@/shared/lib/utils'
import type { InterestLevel, Interests } from './search'

type Level = InterestLevel | 'neutral'

const OPTIONS = CATEGORY_ORDER.filter((c) => c !== 'other')
const NEXT: Record<Level, Level> = { neutral: 'love', love: 'hate', hate: 'neutral' }
const SPOKEN: Record<Level, string> = { neutral: 'neutral', love: 'loved', hate: 'avoided' }

const LOOK: Record<Level, string> = {
  neutral: 'border-control-border bg-control text-secondary-foreground hover:bg-accent',
  love: 'border-primary bg-primary font-medium text-primary-foreground',
  hate: 'border-control bg-avoid text-subtle line-through',
}

function Heart() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z" />
    </svg>
  )
}

/** "2 loved · 1 avoided", or null when every kind is neutral. */
export function interestSummary(interests: Interests): string | null {
  const levels = Object.values(interests)
  const loved = levels.filter((l) => l === 'love').length
  const avoided = levels.filter((l) => l === 'hate').length
  const parts = [loved && `${loved} loved`, avoided && `${avoided} avoided`].filter(Boolean)
  return parts.length > 0 ? parts.join(' · ') : null
}

interface InterestChipsProps {
  value: Interests
  onChange: (next: Interests) => void
}

/**
 * One chip per kind of place. A click moves it neutral → loved → avoided → neutral. Loved kinds
 * count for more and avoided ones for less; none is ever filtered out.
 */
export function InterestChips({ value, onChange }: InterestChipsProps) {
  const summary = interestSummary(value)

  const cycle = (category: PoiCategory) => {
    const next = NEXT[value[category] ?? 'neutral']
    const { [category]: _old, ...rest } = value
    onChange(next === 'neutral' ? rest : { ...rest, [category]: next })
  }

  return (
    <section className="flex flex-col gap-2.5" aria-labelledby="interests-label">
      <div className="flex items-baseline justify-between text-[13px]">
        <span id="interests-label" className="text-muted-foreground">
          Interests
        </span>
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
      <div className="flex flex-wrap gap-2">
        {OPTIONS.map((category) => {
          const level = value[category] ?? 'neutral'
          const { label } = CATEGORIES[category]
          return (
            <button
              key={category}
              type="button"
              aria-label={`${label}, ${SPOKEN[level]}. Click to change.`}
              onClick={() => cycle(category)}
              className={cn(
                'inline-flex h-[34px] flex-[1_0_auto] items-center justify-center gap-1.5 rounded-control border px-3.5 text-[13px] transition-colors',
                'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring',
                LOOK[level],
              )}
            >
              {/* Every chip keeps the heart's width, so loving one never reflows the rows. */}
              {level === 'love' && <Heart />}
              <span className={level === 'love' ? undefined : 'px-[9.5px]'}>{label}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
