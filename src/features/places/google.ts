import type { Poi } from '@/api'
import { env } from '@/shared/config/env'
import type { Lang } from '@/shared/i18n'
import { distanceMeters } from '@/shared/lib/geo'

type GoogleWindow = Window & {
  google?: { maps: { importLibrary: (name: string) => Promise<unknown> } }
  onGoogleMaps?: () => void
}

/** A place as Google has it. */
export interface GooglePlace {
  id: string
  location?: { toJSON: () => { lat: number; lng: number } } | null
}

let loading: Promise<void> | undefined

/** Loads Google's place components, once. Their language is that of the first load. */
export function loadGooglePlaces(lang: Lang): Promise<void> {
  loading ??= new Promise<void>((resolve, reject) => {
    const page = window as GoogleWindow
    page.onGoogleMaps = resolve
    const params = new URLSearchParams({
      key: env.googleMapsKey,
      v: 'weekly',
      loading: 'async',
      callback: 'onGoogleMaps',
      language: lang,
    })
    const script = document.createElement('script')
    script.src = `https://maps.googleapis.com/maps/api/js?${params}`
    script.onerror = () => reject(new Error('Google Maps did not load'))
    document.head.append(script)
  })
    .then(async () => {
      await (window as GoogleWindow).google?.maps.importLibrary('places')
    })
    .catch((error: unknown) => {
      // Offline, perhaps: the next place opened tries again.
      loading = undefined
      throw error
    })
  return loading
}

/** What to look the place up by: the name and address its Google Maps link searches for. */
export function googleQuery(poi: Poi): string | null {
  return URL.parse(poi.google_maps_url)?.searchParams.get('query') ?? null
}

/** Large parks are pinned at different ends by different maps; another town's namesake is further. */
const SAME_PLACE_METERS = 500

/** Whether what Google found by name is where the place is. The backend has no Google id to go by. */
export function isSamePlace(poi: Poi, found: Pick<GooglePlace, 'location'> | undefined): boolean {
  const at = found?.location?.toJSON()
  return !!at && distanceMeters(poi.location, { lat: at.lat, lon: at.lng }) <= SAME_PLACE_METERS
}
