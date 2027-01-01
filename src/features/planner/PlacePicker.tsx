import { useState } from 'react'
import type { PoiSummary } from '@/api'
import { type PlaceRef, placeName, searchPlaces } from '@/features/places'
import { useT } from '@/shared/i18n'
import { IconButton } from '@/shared/ui/button'
import { SearchField } from '@/shared/ui/field'
import { Icon } from '@/shared/ui/icon'

/** A search box over the city's places, and the places picked from it. */
export function PlacePicker({
  label,
  tone,
  pois,
  picked,
  taken,
  onAdd,
  onRemove,
}: {
  label: string
  tone: 'must' | 'avoid'
  pois: PoiSummary[] | undefined
  picked: PlaceRef[]
  /** Ids that cannot be picked here: the other list's, and these. */
  taken: string[]
  onAdd: (place: PlaceRef) => void
  onRemove: (id: string) => void
}) {
  const t = useT()
  const [query, setQuery] = useState('')
  const hits = pois ? searchPlaces(pois, query, { exclude: taken }) : []

  return (
    <div className="flex flex-col gap-2">
      <SearchField
        label={label}
        placeholder={t('places.search')}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {query.trim() !== '' && (
        <ul className="flex flex-col overflow-hidden rounded-field border border-hairline">
          {hits.map((poi) => (
            <li key={poi.id} className="border-b border-hairline last:border-b-0">
              <button
                type="button"
                className="min-h-tap w-full px-3 text-left text-body"
                onClick={() => {
                  onAdd({ id: poi.id, name: placeName(poi, t.lang) })
                  setQuery('')
                }}
              >
                {placeName(poi, t.lang)}
              </button>
            </li>
          ))}
          {hits.length === 0 && (
            <li className="px-3 py-3 text-callout text-ink-muted">
              {pois ? t('places.noMatch') : t('places.loading')}
            </li>
          )}
        </ul>
      )}
      {picked.length > 0 && (
        <ul className="flex flex-col gap-2">
          {picked.map((place) => (
            <li
              key={place.id}
              className="flex items-center gap-3 rounded-card bg-surface py-2 pr-2 pl-3"
            >
              <span className={tone === 'avoid' ? 'text-danger' : 'text-ink'}>
                <Icon name={tone === 'avoid' ? 'ban' : 'check'} />
              </span>
              <div className="flex-1">
                <div className="text-headline">{place.name}</div>
                <div
                  className={`text-footnote ${tone === 'avoid' ? 'text-danger' : 'text-ink-muted'}`}
                >
                  {tone === 'avoid' ? t('common.avoid') : t('common.mustInclude')}
                </div>
              </div>
              <IconButton
                icon="close"
                label={t('places.remove', { name: place.name })}
                className="bg-surface-raised"
                onClick={() => onRemove(place.id)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
