import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { CITIES, type City } from '@/features/city'
import { env } from '@/shared/config/env'
import { type MessageKey, useT } from '@/shared/i18n'
import { CC0, type Licence, ODBL, OSM_COPYRIGHT_URL, type Provider, TIMETABLES } from './sources'
import { formatDay, timetableDateQuery } from './timetables'

function ExternalLink({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="underline">
      {children}
    </a>
  )
}

function LicenceLink({ licence }: { licence: Licence }) {
  return <ExternalLink href={licence.url}>{licence.name}</ExternalLink>
}

function Entry({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <li className="flex flex-col gap-1 border-b border-hairline py-3">
      <div className="text-headline">{title}</div>
      {children && <div className="text-callout text-ink-muted">{children}</div>}
    </li>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col">
      <h2 className="text-footnote text-ink-muted">{title}</h2>
      <ul className="flex flex-col">{children}</ul>
    </section>
  )
}

/** The providers of the cities that are on offer, in the order of the city list. */
export function timetableProviders(
  cities: City[] = CITIES,
): { provider: Provider; cities: City[] }[] {
  const live = cities.filter((city) => city.available)
  return TIMETABLES.flatMap((provider) => {
    const served = live.filter((city) => provider.cities.includes(city.slug))
    return served.length > 0 ? [{ provider, cities: served }] : []
  })
}

/** When a city's timetables were last updated, as the provider's terms ask. */
function UpdateDate({ city }: { city: City }) {
  const t = useT()
  const { data, isPending } = useQuery(timetableDateQuery(city.slug))
  const when = isPending ? '…' : data ? formatDay(data, t.lang) : t('sources.updated.unknown')
  return (
    <div>
      {city.name}: {t('sources.updated')} {when}
    </div>
  )
}

export function DataSources() {
  const t = useT()
  const text = (key: MessageKey) => t(key)
  return (
    <div className="flex flex-col gap-6">
      <p className="text-body text-ink-muted">{text('sources.intro')}</p>

      <Section title={text('sources.timetables')}>
        <li className="py-3 text-callout text-ink-muted">{text('sources.processed')}</li>
        {timetableProviders().map(({ provider, cities }) => (
          <Entry
            key={provider.name}
            title={<ExternalLink href={provider.url}>{provider.name}</ExternalLink>}
          >
            <div>{cities.map((city) => city.name).join(', ')}</div>
            {provider.needsUpdateDate &&
              cities.map((city) => <UpdateDate key={city.slug} city={city} />)}
            {provider.wording && <div>{provider.wording}</div>}
            {provider.licence && (
              <div>
                {t('sources.licence')}: <LicenceLink licence={provider.licence} />
              </div>
            )}
          </Entry>
        ))}
      </Section>

      <Section title={text('sources.places')}>
        <Entry
          title={<ExternalLink href={OSM_COPYRIGHT_URL}>© OpenStreetMap contributors</ExternalLink>}
        >
          {text('sources.osm')} <LicenceLink licence={ODBL} />
        </Entry>
        <Entry title="Wikidata, Wikipedia">
          {text('sources.wiki')} <LicenceLink licence={CC0} />
        </Entry>
        <Entry title={text('sources.ai.title')}>{text('sources.ai')}</Entry>
        {env.googleMapsKey && <Entry title="Google Maps Platform">{text('sources.google')}</Entry>}
      </Section>

      <Section title={text('sources.map')}>
        <Entry title={<ExternalLink href="https://openfreemap.org">OpenFreeMap</ExternalLink>}>
          <ExternalLink href="https://openmaptiles.org">OpenMapTiles</ExternalLink>,{' '}
          <ExternalLink href={OSM_COPYRIGHT_URL}>© OpenStreetMap contributors</ExternalLink>
        </Entry>
      </Section>
    </div>
  )
}
