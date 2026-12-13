import { Check, SearchX } from 'lucide-react'
import type { SearchOutcome } from '@/api'

/** How each of the traveller's own searches was understood, and which of them found nothing. */
export function SearchOutcomes({
  searches,
  areaName,
}: {
  searches: SearchOutcome[]
  areaName: string
}) {
  if (searches.length === 0) return null
  return (
    <ul
      aria-label="Your own interests"
      className="flex flex-col gap-2 rounded-card border border-card-border bg-card px-3.5 py-2.5"
    >
      {searches.map(({ text, matched, expansion }) => {
        const Icon = matched ? Check : SearchX
        return (
          <li key={text} className="flex gap-3 text-[13px]">
            <Icon
              className={`mt-0.5 size-4 shrink-0 ${matched ? 'text-success' : 'text-warning'}`}
              strokeWidth={1.8}
              aria-hidden
            />
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="font-medium">“{text}”</span>
              <span className="text-muted-foreground">Understood as: {expansion.english}</span>
              {!matched && (
                <span className="text-warning">
                  Nothing in {areaName} matches, so it changed nothing.
                </span>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
