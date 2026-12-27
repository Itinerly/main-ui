import { useEffect, useRef, useState } from 'react'
import type { Poi } from '@/api'
import { env } from '@/shared/config/env'
import { useT } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { type GooglePlace, googleQuery, isSamePlace, loadGooglePlaces } from './google'

function element(tag: string, attributes: Record<string, string> = {}, ...children: Element[]) {
  const made = document.createElement(tag)
  for (const [name, value] of Object.entries(attributes)) made.setAttribute(name, value)
  made.append(...children)
  return made
}

/** Finds the place by name, near where ours is. Its own results only have a thumbnail. */
function searchFor(poi: Poi, query: string) {
  const request = Object.assign(element('gmp-place-text-search-request'), {
    textQuery: query,
    maxResultCount: 1,
    locationBias: { lat: poi.location.lat, lng: poi.location.lon },
  })
  const template = document.createElement('template')
  template.slot = 'details-item'
  template.content.append(element('gmp-place-name'))
  return element(
    'gmp-place-search',
    {},
    request,
    template,
    element('gmp-place-attribution'),
  ) as HTMLElement & { places?: GooglePlace[] }
}

const photoCard = (id: string) =>
  element(
    'gmp-place-details-compact',
    { orientation: 'vertical' },
    element('gmp-place-details-place-request', { place: id }),
    element('gmp-place-media', { 'lightbox-preferred': '' }),
    element('gmp-place-rating'),
    element('gmp-place-open-now-status'),
    element('gmp-place-attribution'),
  )

/**
 * A place's photos and rating from Google, in Google's own components (Places UI Kit). Its terms let
 * only these show Google's content beside a map; the Places API may not be used for it. Each place
 * is billed twice, for the search and the card, so render it for an opened place only. A place id
 * from the backend would save the search. Nothing shows without a key, or when Google does not know
 * the place.
 */
export function GooglePhotos({
  poi,
  onShown,
}: {
  poi: Poi
  /** Told the place's id once its card is there, and null if the card then fails. Pass a stable one. */
  onShown: (id: string | null) => void
}) {
  const { lang } = useT()
  const holder = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<'searching' | 'found' | 'none'>('searching')
  const query = env.googleMapsKey ? googleQuery(poi) : null

  useEffect(() => {
    const box = holder.current
    if (!query || !box) return
    let gone = false
    const none = () => {
      if (gone) return
      setState('none')
      onShown(null)
    }
    setState('searching')
    loadGooglePlaces(lang)
      .then(() => {
        if (gone) return
        const search = searchFor(poi, query)
        search.addEventListener('gmp-error', none)
        search.addEventListener('gmp-load', () => {
          if (gone) return
          const place = search.places?.[0]
          if (!place || !isSamePlace(poi, place)) return none()
          const card = photoCard(place.id)
          card.addEventListener('gmp-error', none)
          box.replaceChildren(card)
          setState('found')
          onShown(poi.id)
        })
        box.replaceChildren(search)
      })
      .catch(none)
    return () => {
      gone = true
      box.replaceChildren()
    }
  }, [poi, query, lang, onShown])

  if (!query || state === 'none') return null
  return <div ref={holder} className={cn('mb-2', state === 'searching' && 'invisible')} />
}
