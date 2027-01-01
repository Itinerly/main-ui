import { useQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import {
  CITIES,
  type City,
  CityIcon,
  CityMap,
  citiesQuery,
  cityName,
  searchCities,
  served,
} from '@/features/city'
import { usePlanner } from '@/features/planner'
import { useT } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { Brand } from '@/shared/ui/brand'
import { Button } from '@/shared/ui/button'
import { SearchField } from '@/shared/ui/field'
import { LanguageSwitch } from '@/shared/ui/language-switch'
import { Segmented } from '@/shared/ui/segmented'

type View = 'map' | 'list'

export const Route = createFileRoute('/city')({
  validateSearch: (search): { view?: 'list' } => (search.view === 'list' ? { view: 'list' } : {}),
  component: CityPage,
})

function CityPage() {
  const t = useT()
  const navigate = useNavigate()
  const view: View = Route.useSearch().view ?? 'map'
  const startTrip = usePlanner((s) => s.startTrip)
  const lastSlug = usePlanner((s) => s.draft.citySlug)
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<string>()
  const { data: backend } = useQuery(citiesQuery)
  const all = served(CITIES, backend)
  const cities = served(searchCities(query), backend)
  const open = all.filter((city) => city.available)
  const selected =
    open.find((city) => city.slug === picked) ??
    open.find((city) => city.slug === lastSlug) ??
    open[0]

  const country = (city: City) => {
    // "United Kingdom" is `country.unitedKingdom`.
    const key = city.country.replace(' ', '')
    return t.opt(`country.${key.charAt(0).toLowerCase()}${key.slice(1)}`) ?? city.country
  }

  const pick = (city: City) => {
    startTrip(city)
    navigate({ to: '/plan/explore' })
  }

  const header = (
    <>
      <div className="pointer-events-auto flex h-[52px] items-center justify-between">
        <Link to="/" className="flex min-h-tap items-center rounded-chip">
          <Brand />
        </Link>
        <LanguageSwitch />
      </div>
      <h1 className="sr-only">{t('city.title')}</h1>
      <div className="pointer-events-auto rounded-chip shadow-float">
        <Segmented<View>
          label={t('city.view')}
          value={view}
          options={[
            { value: 'map', label: t('city.view.map') },
            { value: 'list', label: t('city.view.list') },
          ]}
          onChange={(value) =>
            navigate({ to: '/city', search: value === 'list' ? { view: 'list' } : {} })
          }
        />
      </div>
    </>
  )

  if (view === 'map') {
    return (
      <div className="relative size-full">
        <CityMap cities={open} selected={selected?.slug} onSelect={setPicked} />
        <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-1 bg-gradient-to-b from-bg to-transparent px-4 pt-[max(0.25rem,env(safe-area-inset-top))] pb-6 lg:right-auto lg:w-[420px] lg:bg-none">
          {header}
        </div>
        {selected && (
          <section className="absolute inset-x-3 bottom-3 flex flex-col gap-3 rounded-sheet bg-bg p-4 shadow-float lg:right-auto lg:left-4 lg:w-[388px]">
            <div className="flex items-center gap-3">
              <CityIcon slug={selected.slug} />
              <h2 className="flex-1 text-title">{cityName(selected, t.lang)}</h2>
              <span className="text-callout text-ink-muted">{country(selected)}</span>
            </div>
            {selected.placeCount !== undefined && (
              <p className="text-callout text-ink-muted">
                {t('city.toSee', { count: selected.placeCount })}
              </p>
            )}
            <Button onClick={() => pick(selected)}>
              {t('city.explore', { city: cityName(selected, t.lang) })}
            </Button>
          </section>
        )}
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto bg-bg">
      <div className="mx-auto flex min-h-full w-full max-w-[560px] flex-col gap-4 px-4 pt-[max(0.25rem,env(safe-area-inset-top))] pb-safe">
        <div className="flex flex-col gap-1">{header}</div>
        <SearchField
          label={t('city.field')}
          placeholder={t('city.search')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <ul aria-label={t('city.results')} className="flex flex-col gap-2">
          {cities.map((city) => (
            <li key={city.slug}>
              <button
                type="button"
                disabled={!city.available}
                onClick={() => pick(city)}
                className={cn(
                  'flex min-h-16 w-full items-center gap-3 rounded-card bg-surface p-3 text-left',
                  !city.available && 'opacity-50',
                )}
              >
                <CityIcon slug={city.slug} />
                <span className="flex-1">
                  <span className="block text-headline">{cityName(city, t.lang)}</span>
                  <span className="block text-footnote text-ink-muted">
                    {city.available ? country(city) : t('city.soon', { country: country(city) })}
                    {city.placeCount !== undefined &&
                      ` · ${t('map.places', { count: city.placeCount })}`}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        {cities.length === 0 && <p className="text-callout text-ink-muted">{t('city.none')}</p>}
        <p className="mt-auto text-footnote text-ink-muted">{t('city.privacy')}</p>
      </div>
    </div>
  )
}
