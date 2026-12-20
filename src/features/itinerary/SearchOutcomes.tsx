import { Check, CloudOff, SearchX } from 'lucide-react'
import type { SearchOutcome } from '@/api'
import { placeName, usePois } from '@/features/pois'

const ICONS = { matched: Check, unmatched: SearchX, unavailable: CloudOff } as const

/** What each of the traveller's own searches found, and which of them changed nothing. */
export function SearchOutcomes({
  searches,
  areaName,
}: {
  searches: SearchOutcome[]
  areaName: string
}) {
  const { data: pois } = usePois(searches.length > 0)
  if (searches.length === 0) return null
  return (
    <ul
      aria-label="Your own interests"
      className="flex flex-col gap-2 rounded-card border border-card-border bg-card px-3.5 py-2.5"
    >
      {searches.map(({ text, status, top_matches }) => {
        const Icon = ICONS[status]
        return (
          <li key={text} className="flex gap-3 text-[13px]">
            <Icon
              className={`mt-0.5 size-4 shrink-0 ${status === 'matched' ? 'text-success' : 'text-warning'}`}
              strokeWidth={1.8}
              aria-hidden
            />
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="font-medium">“{text}”</span>
              {/* What the search found, not what the routes visit: they need not have any of it. */}
              {pois && top_matches.length > 0 && (
                <span className="text-muted-foreground">
                  Best matches: {top_matches.map((id) => placeName(id, pois)).join(' · ')}
                </span>
              )}
              {status === 'unmatched' && (
                <span className="text-warning">
                  Nothing in {areaName} matches, so it changed nothing.
                </span>
              )}
              {status === 'unavailable' && (
                <span className="text-warning">
                  Searches are not working right now, so the routes were planned without it.
                </span>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
