import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import type { PoiSummary } from '@/api'
import { type City, cityName } from '@/features/city'
import { MapView } from '@/features/map'
import { poisQuery } from '@/features/places'
import { useT } from '@/shared/i18n'
import { useDesktop } from '@/shared/lib/layout'
import { useHeight } from '@/shared/lib/useHeight'
import { IconButton } from '@/shared/ui/button'
import { browsePlaces, type Filter } from './browse'
import { ExploreMap } from './ExploreMap'
import { ExploreSheet } from './ExploreSheet'

/** One list for all renders while the places load, so that nothing redraws for a new one. */
const NO_POIS: PoiSummary[] = []

/** The city: every place it has, before anything is asked about the day. */
export function Explore({
  city,
  onBack,
  onRoutes,
}: {
  city: City
  onBack: () => void
  onRoutes: () => void
}) {
  const t = useT()
  const { data: pois, isError, refetch } = useQuery(poisQuery(city))
  const [query, setQuery] = useState('')
  // Null until the traveller picks: the recommended places, where the city has any.
  const [picked, setFilter] = useState<Filter | null>(null)
  const [listOpen, setListOpen] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const sheet = useHeight()
  const desktop = useDesktop()
  const hasTop = useMemo(() => pois?.some((poi) => poi.recommended) ?? false, [pois])
  const filter = useMemo(() => picked ?? { top: hasTop, categories: [] }, [picked, hasTop])
  const shown = useMemo(() => browsePlaces(pois ?? NO_POIS, query, filter), [pois, query, filter])
  const selected = pois?.find((p) => p.id === selectedId)
  const failed = isError && !pois
  const name = cityName(city, t.lang)

  return (
    <div className="relative size-full">
      <MapView centre={city.centre}>
        <ExploreMap
          all={pois ?? NO_POIS}
          shown={shown}
          selected={selected}
          onSelect={setSelectedId}
        />
      </MapView>

      {/* On a phone the list and an opened place cover the map, and this with it. */}
      {(desktop || (!selected && !listOpen)) && (
        <header className="absolute inset-x-0 top-0 flex items-center gap-3 px-4 pt-safe lg:left-[420px] lg:pt-4">
          <IconButton
            icon="back"
            label={t('common.back')}
            className="shadow-float"
            onClick={onBack}
          />
          <p className="rounded-chip bg-bg px-4 py-2 text-headline shadow-float">
            {name}
            {!failed && (
              <span className="text-footnote text-ink-muted">
                {` · ${pois ? t('map.places', { count: shown.length }) : t('map.loading')}`}
              </span>
            )}
          </p>
        </header>
      )}

      <ExploreSheet
        sheetRef={desktop || listOpen ? undefined : sheet.ref}
        title={name}
        all={pois}
        shown={shown}
        timezone={city.timezone}
        failed={failed}
        onRetry={() => void refetch()}
        query={query}
        onQuery={setQuery}
        filter={filter}
        onFilter={setFilter}
        listOpen={listOpen}
        onList={setListOpen}
        selected={selected}
        onSelect={setSelectedId}
        onBack={onBack}
        onRoutes={onRoutes}
      />
    </div>
  )
}
