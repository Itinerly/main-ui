import { Loader2 } from 'lucide-react'
import { memo, type ReactNode, useCallback, useEffect, useMemo, useRef } from 'react'
import type { Poi } from '@/api'
import { flyToPlace, useMainMap } from '@/features/map'
import { cn } from '@/shared/lib/utils'
import { Notice } from '@/shared/ui/notice'
import { SearchInput } from '@/shared/ui/search-input'
import { CATEGORIES, primaryCategory } from './categories'
import { usePlaceSearch, useSearchedPois } from './placeSearch'
import { byPopularity, poiName, typicalVisit } from './poi'
import { usePois } from './queries'

/** Only drawn again when it changes itself: there are over a thousand, and a click changes two. */
const PlaceRow = memo(function PlaceRow({
  poi,
  rank,
  selected,
  mark,
  onPick,
}: {
  poi: Poi
  rank: number
  selected: boolean
  mark: ReactNode
  onPick: (poi: Poi) => void
}) {
  const category = CATEGORIES[primaryCategory(poi.categories)]
  const visit = typicalVisit(poi)
  return (
    // Scrolled into view, it stops below the panel's sticky header.
    <li data-poi={poi.id} className="scroll-mt-[90px]">
      <button
        type="button"
        aria-pressed={selected}
        onClick={() => onPick(poi)}
        className={cn(
          'flex w-full items-center gap-3 rounded-control border px-2.5 py-2 text-left text-foreground transition-colors',
          'focus-visible:outline-2 focus-visible:outline-ring',
          selected ? 'border-edge bg-card' : 'border-transparent hover:bg-card',
        )}
      >
        <span className="w-7 shrink-0 text-right text-[12.5px] text-faint">{rank}</span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-[14.5px] leading-[1.3] font-medium">{poiName(poi)}</span>
          <span className="flex items-center gap-[7px] text-[12.5px] text-muted-foreground">
            <span
              className="size-2 shrink-0 rounded-full"
              style={{ background: category.color }}
              aria-hidden
            />
            {visit ? `${category.label} · ${visit}` : category.label}
          </span>
        </span>
        {mark}
      </button>
    </li>
  )
})

interface ExplorePanelProps {
  selectedId: string | null
  onSelect: (id: string | null) => void
  /**
   * What to show at the end of a place's row, such as how it was picked for the plan. Nothing where
   * there is nothing to show, so that the row is not drawn again for it.
   */
  rowMark?: (poi: Poi) => ReactNode
}

/**
 * Every place in the city, best known first. Picking one here picks it on the map too (and
 * opens its card there); picking one on the map scrolls it into view here. The search narrows
 * down this list and the map's places together.
 */
export function ExplorePanel({ selectedId, onSelect, rowMark }: ExplorePanelProps) {
  const { data: pois, isPending, error, refetch } = usePois()
  const map = useMainMap()
  const panel = useRef<HTMLElement>(null)
  const list = useRef<HTMLOListElement>(null)
  const typed = usePlaceSearch((s) => s.typed)
  const setTyped = usePlaceSearch((s) => s.setTyped)
  const ranked = useMemo(() => (pois ? byPopularity(pois) : []), [pois])
  // A place keeps its rank in the whole city while a search hides the ones above it.
  const ranks = useMemo(() => new Map(ranked.map((poi, i) => [poi.id, i + 1])), [ranked])
  const found = useSearchedPois(ranked)

  useEffect(() => {
    if (!selectedId) return
    list.current
      ?.querySelector(`[data-poi="${CSS.escape(selectedId)}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  }, [selectedId])

  const search = (text: string) => {
    setTyped(text)
    // The best matches are at the top of the list, which may be scrolled far down.
    panel.current?.scrollIntoView({ block: 'start' })
  }

  const latestSelect = useRef(onSelect)
  useEffect(() => {
    latestSelect.current = onSelect
  })
  const pick = useCallback(
    (poi: Poi) => {
      latestSelect.current(poi.id)
      if (map) flyToPlace(map, [poi.location.lon, poi.location.lat])
    },
    [map],
  )

  return (
    <section ref={panel} className="flex flex-col" aria-labelledby="explore-title">
      <header className="sticky top-0 z-10 flex flex-col gap-2.5 bg-panel px-4 pt-1 pb-2.5">
        <div className="flex items-baseline justify-between gap-3">
          <h1 id="explore-title" className="font-serif text-[24px] leading-none font-normal">
            Top places
          </h1>
          {pois && (
            <span className="text-[13px] text-muted-foreground">
              {typed.trim() && `${found.length.toLocaleString('en-GB')} of `}
              {pois.length.toLocaleString('en-GB')} places · by popularity
            </span>
          )}
        </div>
        <SearchInput
          aria-label="Search places"
          placeholder="Search places"
          value={typed}
          onChange={(event) => search(event.target.value)}
        />
      </header>

      {isPending && (
        <p className="flex items-center gap-2 px-4 py-2 text-muted-foreground" role="status">
          <Loader2 className="size-4 animate-spin" aria-hidden /> Loading places…
        </p>
      )}

      {error && (
        <div className="px-4">
          <Notice
            tone="error"
            title="Could not load places"
            action={
              <button
                type="button"
                className="font-medium text-link hover:text-foreground"
                onClick={() => refetch()}
              >
                Try again
              </button>
            }
          >
            {error.message}
          </Notice>
        </div>
      )}

      {pois && typed.trim() && found.length === 0 && (
        <p role="status" className="px-4 text-[13px] text-muted-foreground">
          No place has that name.
        </p>
      )}

      {found.length > 0 && (
        <ol ref={list} className="flex flex-col gap-0.5 px-1.5 pb-3" aria-label="Places">
          {found.map((poi) => (
            <PlaceRow
              key={poi.id}
              poi={poi}
              rank={ranks.get(poi.id) ?? 0}
              selected={poi.id === selectedId}
              mark={rowMark?.(poi)}
              onPick={pick}
            />
          ))}
        </ol>
      )}
    </section>
  )
}
