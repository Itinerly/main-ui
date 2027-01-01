import type { ReactNode } from 'react'
import type { PoiSummary } from '@/api'
import { CategoryIcon, categoryName, openNow, PlacePage, placeName } from '@/features/places'
import { useT } from '@/shared/i18n'
import { useDesktop } from '@/shared/lib/layout'
import { cn } from '@/shared/lib/utils'
import { Button, IconButton } from '@/shared/ui/button'
import { Chip } from '@/shared/ui/chip'
import { SearchField } from '@/shared/ui/field'
import { Icon } from '@/shared/ui/icon'
import { Alert } from '@/shared/ui/notice'
import { Segmented } from '@/shared/ui/segmented'
import { categoryCounts, type Filter } from './browse'

/** Enough kinds to pick from without a row that never ends. */
const KINDS = 6
function Rows({
  pois,
  timezone,
  onSelect,
}: {
  pois: PoiSummary[]
  timezone: string
  onSelect: (id: string) => void
}) {
  const t = useT()
  if (pois.length === 0) {
    return <p className="px-4 text-callout text-ink-muted lg:px-6">{t('explore.none')}</p>
  }
  return (
    <ul className="min-h-0 flex-1 overflow-y-auto">
      {pois.map((poi) => {
        const kind = poi.categories[0]
        const line = [kind && categoryName(kind, t), openNow(poi, timezone, t)].filter(Boolean)
        // A big city has thousands of rows: the browser lays out only those near the screen.
        return (
          <li
            key={poi.id}
            className="border-b border-hairline [contain-intrinsic-size:auto_69px] [content-visibility:auto]"
          >
            <button
              type="button"
              className="flex min-h-[68px] w-full items-center gap-3 px-4 text-left lg:px-6"
              onClick={() => onSelect(poi.id)}
            >
              <CategoryIcon categories={poi.categories} />
              <span className="min-w-0">
                <span className="block truncate text-headline">{placeName(poi, t.lang)}</span>
                <span className="block truncate text-callout text-ink-muted first-letter:uppercase">
                  {line.join(' · ')}
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/**
 * The city's places beside or over the map. On a phone it is a low sheet with the search and the
 * filters, which the list and an opened place take the whole screen from; the desktop's panel has
 * room for the list always.
 */
export function ExploreSheet({
  sheetRef,
  title,
  all,
  shown,
  timezone,
  failed,
  onRetry,
  query,
  onQuery,
  filter,
  onFilter,
  listOpen,
  onList,
  selected,
  onSelect,
  onBack,
  onRoutes,
}: {
  sheetRef?: (element: HTMLElement | null) => void
  /** The city's name. */
  title: string
  /** Undefined while the places load. */
  all: PoiSummary[] | undefined
  /** Those that match the search and the filter. */
  shown: PoiSummary[]
  timezone: string
  failed: boolean
  onRetry: () => void
  query: string
  onQuery: (query: string) => void
  filter: Filter
  onFilter: (filter: Filter) => void
  /** On a phone: the list instead of the map. */
  listOpen: boolean
  onList: (open: boolean) => void
  selected: PoiSummary | undefined
  onSelect: (id: string | null) => void
  onBack: () => void
  onRoutes: () => void
}) {
  const t = useT()
  const desktop = useDesktop()
  const panel =
    'absolute inset-y-0 left-0 z-10 flex w-full flex-col bg-bg lg:w-[420px] lg:shadow-float'

  if (selected) {
    return (
      <div className={panel}>
        <PlacePage
          key={selected.id}
          id={selected.id}
          name={placeName(selected, t.lang)}
          timezone={timezone}
          onBack={() => onSelect(null)}
        />
      </div>
    )
  }

  const full = desktop || listOpen
  const hasTop = all?.some((poi) => poi.recommended)
  const chip = (key: string, pressed: boolean, next: Filter, label: ReactNode) => (
    <Chip key={key} className="shrink-0" pressed={pressed} onClick={() => onFilter(next)}>
      {label}
    </Chip>
  )
  const searching = query.trim() !== ''

  return (
    <div
      ref={sheetRef}
      className={cn(
        'flex flex-col gap-3',
        full
          ? `${panel} pt-[max(0.75rem,env(safe-area-inset-top))] lg:pt-4`
          : 'absolute inset-x-0 bottom-0 rounded-t-sheet bg-bg pt-3 pb-safe shadow-float',
      )}
    >
      {full && !desktop && (
        <header className="flex items-center gap-3 px-4">
          <IconButton icon="back" label={t('common.back')} onClick={onBack} />
          <h1 className="text-title">{title}</h1>
        </header>
      )}
      <div className="px-4 lg:px-6">
        <Segmented<'places' | 'routes'>
          label={t('explore.tabs')}
          value="places"
          options={[
            { value: 'places', label: t('explore.tab.places') },
            { value: 'routes', label: t('explore.tab.routes') },
          ]}
          onChange={(tab) => tab === 'routes' && onRoutes()}
        />
      </div>
      {failed && (
        <div className="flex flex-col gap-3 px-4 lg:px-6">
          <Alert title={t('explore.failed.title')}>{t('explore.failed.text')}</Alert>
          <Button variant="quiet" onClick={onRetry}>
            {t('common.tryAgain')}
          </Button>
        </div>
      )}
      {all && (
        <>
          <SearchField
            className="px-4 lg:px-6"
            label={t('places.search')}
            placeholder={t('explore.search', { count: all.length })}
            value={query}
            onChange={(e) => {
              onQuery(e.target.value)
              if (e.target.value) onList(true)
            }}
          />
          <fieldset
            aria-label={t('explore.filters')}
            className="m-0 flex min-w-0 shrink-0 gap-2 overflow-x-auto border-0 px-4 py-0.5 lg:flex-wrap lg:overflow-x-visible lg:px-6"
          >
            {hasTop &&
              chip(
                'top',
                filter.top,
                { top: true, categories: [] },
                <span className="flex items-center gap-1">
                  <Icon name="star" size={18} />
                  {t('explore.topPicks')}
                </span>,
              )}
            {chip(
              'all',
              !filter.top && filter.categories.length === 0,
              { top: false, categories: [] },
              t('explore.all'),
            )}
            {categoryCounts(all)
              .slice(0, KINDS)
              .map(({ category }) => {
                const on = filter.categories.includes(category)
                return chip(
                  category,
                  on,
                  {
                    top: false,
                    categories: on
                      ? filter.categories.filter((c) => c !== category)
                      : [...filter.categories, category],
                  },
                  <span className="inline-block first-letter:uppercase">
                    {categoryName(category, t)}
                  </span>,
                )
              })}
          </fieldset>
          <div className="flex min-h-tap items-center justify-between gap-3 px-4 text-callout text-ink-muted lg:px-6">
            <span>
              {searching
                ? t('explore.sorted.found', { count: shown.length })
                : t(filter.top ? 'explore.sorted.top' : 'explore.sorted.all')}
            </span>
            {!desktop && (
              <button
                type="button"
                className="flex min-h-tap items-center gap-1 font-semibold text-ink"
                onClick={() => {
                  if (listOpen) onQuery('')
                  onList(!listOpen)
                }}
              >
                <Icon name={listOpen ? 'map' : 'list'} size={16} />
                {t(listOpen ? 'explore.map' : 'explore.list')}
              </button>
            )}
          </div>
          {full && <Rows pois={shown} timezone={timezone} onSelect={onSelect} />}
        </>
      )}
    </div>
  )
}
