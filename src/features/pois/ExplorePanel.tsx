import { Loader2 } from 'lucide-react'
import { useEffect, useMemo, useRef } from 'react'
import type { Poi } from '@/api'
import { flyToPlace, useMainMap } from '@/features/map'
import { cn } from '@/shared/lib/utils'
import { Notice } from '@/shared/ui/notice'
import { CATEGORIES, primaryCategory } from './categories'
import { byPopularity, poiName, typicalVisit } from './poi'
import { usePois } from './queries'

function PlaceRow({
  poi,
  rank,
  selected,
  onPick,
}: {
  poi: Poi
  rank: number
  selected: boolean
  onPick: (poi: Poi) => void
}) {
  const category = CATEGORIES[primaryCategory(poi.categories)]
  const visit = typicalVisit(poi)
  return (
    <li data-poi={poi.id}>
      <button
        type="button"
        aria-pressed={selected}
        onClick={() => onPick(poi)}
        className={cn(
          'flex w-full items-center gap-3 rounded-control border p-3 text-left text-foreground transition-colors',
          'focus-visible:outline-2 focus-visible:outline-ring',
          selected ? 'border-edge bg-card' : 'border-transparent hover:bg-card',
        )}
      >
        <span className="w-[18px] shrink-0 text-right text-[12.5px] text-faint">{rank}</span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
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
      </button>
    </li>
  )
}

interface ExplorePanelProps {
  selectedId: string | null
  onSelect: (id: string | null) => void
}

/**
 * Every place in the city, best known first. Picking one here picks it on the map too (and
 * opens its card there); picking one on the map scrolls it into view here.
 */
export function ExplorePanel({ selectedId, onSelect }: ExplorePanelProps) {
  const { data: pois, isPending, error, refetch } = usePois()
  const map = useMainMap()
  const list = useRef<HTMLOListElement>(null)
  const ranked = useMemo(() => (pois ? byPopularity(pois) : []), [pois])

  useEffect(() => {
    if (!selectedId) return
    list.current
      ?.querySelector(`[data-poi="${CSS.escape(selectedId)}"]`)
      ?.scrollIntoView({ block: 'nearest' })
  }, [selectedId])

  const pick = (poi: Poi) => {
    onSelect(poi.id)
    if (map) flyToPlace(map, [poi.location.lon, poi.location.lat])
  }

  return (
    <section className="flex flex-col" aria-labelledby="explore-title">
      <header className="sticky top-0 z-10 flex items-baseline justify-between gap-3 bg-panel px-[22px] pt-1.5 pb-3">
        <h1 id="explore-title" className="font-serif text-[28px] leading-none font-normal">
          Top places
        </h1>
        {pois && (
          <span className="text-[13px] text-muted-foreground">
            {pois.length.toLocaleString('en-GB')} places · by popularity
          </span>
        )}
      </header>

      {isPending && (
        <p className="flex items-center gap-2 px-[22px] py-3 text-muted-foreground" role="status">
          <Loader2 className="size-4 animate-spin" aria-hidden /> Loading places…
        </p>
      )}

      {error && (
        <div className="px-[22px]">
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

      {pois && (
        <ol ref={list} className="flex flex-col gap-0.5 px-2.5 pb-[18px]" aria-label="Places">
          {ranked.map((poi, i) => (
            <PlaceRow
              key={poi.id}
              poi={poi}
              rank={i + 1}
              selected={poi.id === selectedId}
              onPick={pick}
            />
          ))}
        </ol>
      )}
    </section>
  )
}
