import { useQuery } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { type City, citiesQuery, cityName, searchCities, served } from '@/features/city'
import { usePlanner } from '@/features/planner'
import { useT } from '@/shared/i18n'
import { Brand } from '@/shared/ui/brand'
import { SearchField } from '@/shared/ui/field'
import { Icon } from '@/shared/ui/icon'
import { LanguageSwitch } from '@/shared/ui/language-switch'
import { Page } from '@/shared/ui/page'

export const Route = createFileRoute('/city')({ component: CityPage })

function CityPage() {
  const t = useT()
  const navigate = useNavigate()
  const startTrip = usePlanner((s) => s.startTrip)
  const [query, setQuery] = useState('')
  const { data: backend } = useQuery(citiesQuery)
  const cities = served(searchCities(query), backend)

  const country = (city: City) => (city.country === 'Poland' ? t('country.poland') : city.country)

  const pick = (city: City) => {
    startTrip(city)
    navigate({ to: '/plan/explore' })
  }

  return (
    <Page>
      <div className="flex items-center justify-between">
        <Brand size={24} />
        <LanguageSwitch />
      </div>
      <h1 className="text-large-title">{t('city.title')}</h1>
      <SearchField
        label={t('city.field')}
        placeholder={t('city.search')}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <section className="flex flex-col">
        <h2 className="text-footnote text-ink-muted">
          {query.trim() ? t('city.results') : t('city.popular')}
        </h2>
        {cities.map((city) => (
          <button
            key={city.slug}
            type="button"
            disabled={!city.available}
            onClick={() => pick(city)}
            className="flex h-[60px] items-center gap-3 border-b border-hairline px-4 text-left disabled:opacity-50"
          >
            <Icon name="pin" />
            <span className="flex-1">
              <span className="block text-headline">{cityName(city, t.lang)}</span>
              <span className="block text-footnote text-ink-muted">
                {city.available ? country(city) : t('city.soon', { country: country(city) })}
                {city.placeCount !== undefined &&
                  ` · ${t('map.places', { count: city.placeCount })}`}
              </span>
            </span>
          </button>
        ))}
        {cities.length === 0 && (
          <p className="py-4 text-callout text-ink-muted">{t('city.none')}</p>
        )}
      </section>
      <p className="mt-auto text-footnote lg:mt-4 text-ink-muted">{t('city.privacy')}</p>
    </Page>
  )
}
