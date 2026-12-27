import type { Poi, PoiCategory } from '@/api'
import { categoryName, categoryNames, PlaceDetails, placeName } from '@/features/places'
import { useT } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { Button, IconButton } from '@/shared/ui/button'
import { Chip } from '@/shared/ui/chip'
import { SearchField } from '@/shared/ui/field'
import { Alert } from '@/shared/ui/notice'
import { categoryCounts } from './browse'

/**
 * What the map shows, to narrow down and read about. On a phone the list opens only for a search,
 * so that the map stays in sight; the desktop's panel has room for it always.
 */
export function ExploreSheet({
  sheetRef,
  all,
  shown,
  timezone,
  failed,
  onRetry,
  query,
  onQuery,
  categories,
  onCategories,
  selected,
  onSelect,
  onNext,
}: {
  sheetRef?: (element: HTMLElement | null) => void
  /** Undefined while the places load. */
  all: Poi[] | undefined
  /** Those that match the search and the categories. */
  shown: Poi[]
  timezone: string
  failed: boolean
  onRetry: () => void
  query: string
  onQuery: (query: string) => void
  categories: PoiCategory[]
  onCategories: (categories: PoiCategory[]) => void
  selected: Poi | undefined
  onSelect: (id: string | null) => void
  onNext: () => void
}) {
  const t = useT()
  return (
    <div
      ref={sheetRef}
      className="absolute inset-x-0 bottom-0 flex flex-col gap-3 rounded-t-sheet bg-bg px-4 pt-4 pb-safe shadow-float lg:inset-y-0 lg:right-auto lg:w-[420px] lg:overflow-y-auto lg:rounded-none lg:px-6 lg:pt-16"
    >
      {failed && (
        <>
          <Alert title={t('explore.failed.title')}>{t('explore.failed.text')}</Alert>
          <Button variant="quiet" onClick={onRetry}>
            {t('common.tryAgain')}
          </Button>
        </>
      )}
      {selected ? (
        <>
          <div className="flex items-start gap-3">
            <div className="flex-1">
              <h2 className="text-headline">{placeName(selected, t.lang)}</h2>
              <p className="text-footnote text-ink-muted">{categoryNames(selected, t)}</p>
            </div>
            <IconButton icon="close" label={t('common.close')} onClick={() => onSelect(null)} />
          </div>
          <div className="max-h-[35dvh] overflow-y-auto lg:max-h-none lg:min-h-0">
            <PlaceDetails poi={selected} timezone={timezone} />
          </div>
        </>
      ) : (
        all && (
          <>
            <SearchField
              label={t('explore.title')}
              placeholder={t('places.search')}
              value={query}
              onChange={(e) => onQuery(e.target.value)}
            />
            <fieldset
              aria-label={t('explore.filters')}
              className="-mx-4 flex shrink-0 gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0"
            >
              {categoryCounts(all).map(({ category, count }) => (
                <Chip
                  key={category}
                  className="shrink-0"
                  pressed={categories.includes(category)}
                  onClick={() =>
                    onCategories(
                      categories.includes(category)
                        ? categories.filter((c) => c !== category)
                        : [...categories, category],
                    )
                  }
                >
                  <span className="inline-block first-letter:uppercase">
                    {categoryName(category, t)} · {count}
                  </span>
                </Chip>
              ))}
            </fieldset>
            {shown.length === 0 ? (
              <p className="text-callout text-ink-muted">{t('explore.none')}</p>
            ) : (
              <ul
                className={cn(
                  'max-h-[30dvh] flex-col overflow-y-auto lg:flex lg:max-h-none lg:min-h-40',
                  query.trim() ? 'flex' : 'hidden',
                )}
              >
                {shown.map((poi) => (
                  <li key={poi.id} className="border-b border-hairline last:border-b-0">
                    <button
                      type="button"
                      className="min-h-tap w-full py-2 text-left"
                      onClick={() => onSelect(poi.id)}
                    >
                      <span className="block text-body">{placeName(poi, t.lang)}</span>
                      <span className="block text-footnote text-ink-muted">
                        {categoryNames(poi, t)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )
      )}
      <Button className="shrink-0 lg:mt-auto" onClick={onNext}>
        {t('explore.next')}
      </Button>
    </div>
  )
}
