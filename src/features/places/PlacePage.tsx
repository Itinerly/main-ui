import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import type { Poi } from '@/api'
import { useT } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { IconButton } from '@/shared/ui/button'
import { Icon, type IconName } from '@/shared/ui/icon'
import { categoryName, descriptionOf, weekHours } from './facts'
import { GooglePhotos } from './GooglePhotos'
import { placeName, poiQuery } from './places'

function Section({
  icon,
  title,
  children,
}: {
  icon: IconName
  title: string
  children: ReactNode
}) {
  return (
    <section className="flex items-start gap-3 border-t border-hairline py-3">
      <Icon name={icon} size={22} />
      <div className="min-w-0 flex-1">
        <h3 className="text-footnote text-ink-muted">{title}</h3>
        {children}
      </div>
    </section>
  )
}

function Details({ poi, timezone }: { poi: Poi; timezone: string }) {
  const t = useT()
  const description = descriptionOf(poi, t)
  const week = weekHours(poi, timezone, t)
  const { free_entry: free, wheelchair, good_for_children: children } = poi.attributes
  // Unknown is not "no": only what the backend knows is said.
  const notes = [
    free === true && t('stop.free'),
    free === false && t('stop.paid'),
    wheelchair && t(`stop.wheelchair.${wheelchair}`),
    children === true && t('stop.children'),
  ].filter(Boolean)
  const other = t.lang === 'pl' ? poi.name_en : poi.name_pl
  return (
    <>
      <GooglePhotos key={poi.id} poi={poi} />
      {other && other !== placeName(poi, t.lang) && (
        <p className="text-callout text-ink-muted">{other}</p>
      )}
      <ul className="my-2 flex flex-wrap gap-2 text-callout">
        {poi.recommended && (
          <li className="flex items-center gap-1 rounded-chip border border-ink px-3 py-1 font-semibold">
            <Icon name="star" size={15} />
            {t('place.topPick')}
          </li>
        )}
        {poi.categories.map((category) => (
          <li key={category} className="rounded-chip bg-surface px-3 py-1 first-letter:uppercase">
            {categoryName(category, t)}
          </li>
        ))}
      </ul>
      {description && <p className="mb-3 text-body">{description}</p>}
      {week && (
        <Section icon="clock" title={t('place.hours')}>
          <dl className="text-callout">
            {week.map(({ day, hours, today }) => (
              <div key={day} className={cn('flex justify-between gap-3', today && 'font-bold')}>
                <dt className="first-letter:uppercase">{day}</dt>
                <dd>{hours}</dd>
              </div>
            ))}
          </dl>
        </Section>
      )}
      {poi.address && (
        <Section icon="pin" title={t('place.address')}>
          <p className="text-body">{poi.address}</p>
        </Section>
      )}
      {poi.visit_duration && (
        <Section icon="walker" title={t('place.visit')}>
          <p className="text-body">
            {t('place.visit.minutes', { minutes: poi.visit_duration.avg_m })}
          </p>
        </Section>
      )}
      {notes.length > 0 && (
        <Section icon="check" title={t('place.goodToKnow')}>
          <p className="text-body first-letter:uppercase">{notes.join(' · ')}</p>
        </Section>
      )}
    </>
  )
}

/**
 * All that is known of one place, filling what holds it, with the way to Google Maps always in
 * reach. `name` is the one the list had, shown while the rest loads.
 */
export function PlacePage({
  id,
  name,
  timezone,
  onBack,
}: {
  id: string
  name: string
  timezone: string
  onBack: () => void
}) {
  const t = useT()
  const { data: poi, isError, refetch } = useQuery(poiQuery(id))
  return (
    <article className="flex size-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 lg:px-6">
        <header className="flex items-start gap-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2">
          <IconButton icon="back" label={t('common.back')} onClick={onBack} />
          <h2 className="min-w-0 flex-1 pt-1.5 text-title">
            {poi ? placeName(poi, t.lang) : name}
          </h2>
        </header>
        {poi && <Details poi={poi} timezone={timezone} />}
        {!poi &&
          (isError ? (
            <button type="button" className="min-h-tap underline" onClick={() => void refetch()}>
              {t('place.failed')}
            </button>
          ) : (
            <p className="text-callout text-ink-muted">{t('place.loading')}</p>
          ))}
      </div>
      {poi && (
        <footer className="border-t border-hairline px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] lg:px-6">
          <a
            href={poi.google_maps_url}
            target="_blank"
            rel="noreferrer"
            className="flex h-[52px] items-center justify-center gap-2 rounded-chip bg-ink text-headline text-on-ink"
          >
            <Icon name="map" size={20} />
            {t('stop.googleMaps')}
          </a>
        </footer>
      )}
    </article>
  )
}
