import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import type { PoiCategory, PoiSummary } from '@/api'
import { type City, cityName } from '@/features/city'
import { MapView } from '@/features/map'
import { poisQuery } from '@/features/places'
import { useT } from '@/shared/i18n'
import { useDesktop } from '@/shared/lib/layout'
import { useHeight } from '@/shared/lib/useHeight'
import { IconButton } from '@/shared/ui/button'
import { browsePlaces } from './browse'
import { ExploreMap } from './ExploreMap'
import { ExploreSheet } from './ExploreSheet'

/** One list for all renders while the places load, so that nothing redraws for a new one. */
const NO_POIS: PoiSummary[] = []

/** The step after the city: every place it has, before anything is asked about the day. */
export function Explore({
  city,
  onBack,
  onNext,
}: {
  city: City
  onBack: () => void
  onNext: () => void
}) {
  const t = useT()
  const { data: pois, isError, refetch } = useQuery(poisQuery(city))
  const [query, setQuery] = useState('')
  const [categories, setCategories] = useState<PoiCategory[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const sheet = useHeight()
  const desktop = useDesktop()
  const shown = useMemo(
    () => browsePlaces(pois ?? NO_POIS, query, categories),
    [pois, query, categories],
  )
  const selected = shown.find((p) => p.id === selectedId)
  const failed = isError && !pois

  return (
    <div className="relative size-full">
      <MapView centre={city.centre}>
        <ExploreMap
          all={pois ?? NO_POIS}
          shown={shown}
          selected={selected}
          timezone={city.timezone}
          coveredPx={sheet.height}
          onSelect={setSelectedId}
        />
      </MapView>

      <header className="absolute inset-x-0 top-0 flex items-center gap-3 px-4 pt-safe lg:left-[420px] lg:pt-4">
        <IconButton
          icon="back"
          label={t('common.back')}
          className="shadow-float"
          onClick={onBack}
        />
        <h1 className="rounded-chip bg-bg px-4 py-2 text-headline shadow-float">
          {cityName(city, t.lang)}
          {!failed && (
            <span className="text-footnote text-ink-muted">
              {` · ${pois ? t('map.places', { count: shown.length }) : t('map.loading')}`}
            </span>
          )}
        </h1>
      </header>

      <ExploreSheet
        sheetRef={sheet.ref}
        all={pois}
        shown={shown}
        timezone={city.timezone}
        failed={failed}
        onRetry={() => void refetch()}
        query={query}
        onQuery={setQuery}
        categories={categories}
        onCategories={setCategories}
        selected={desktop ? undefined : selected}
        onSelect={setSelectedId}
        onNext={onNext}
      />
    </div>
  )
}
