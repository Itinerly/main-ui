import type { FeatureCollection, Point } from 'geojson'
import type { Poi } from '@/api'
import { type City, PIN_NAME, type StartPoint } from '@/features/city'
import { placeName } from '@/features/places'
import type { Lang } from '@/shared/i18n'
import { distanceMeters } from '@/shared/lib/geo'

/** The routing graph covers the city's places, so a start outside that circle cannot be planned from. */
export function isInsideCity(city: City, point: { lat: number; lon: number }): boolean {
  return distanceMeters(city.centre, point) <= city.radiusMeters
}

/** A start point the traveller dropped on the map. The name is what the later screens show. */
export function droppedPin(lat: number, lon: number): StartPoint {
  return { name: PIN_NAME, lat, lon }
}

/** How well known a place is: how many languages' Wikipedias have it, or about that. */
const fameOf = (poi: Poi) => poi.statistics?.wikidata_sitelinks ?? 0

/** Which of the places drawn near a point is the nearest to it, on the screen. */
export function nearestId(
  places: { id: string; at: { x: number; y: number } }[],
  point: { x: number; y: number },
): string | undefined {
  const far = ({ at }: { at: { x: number; y: number } }) =>
    Math.hypot(at.x - point.x, at.y - point.y)
  return [...places].sort((a, b) => far(a) - far(b))[0]?.id
}

/** The places as one GeoJSON collection, for a map layer that can draw hundreds of them. */
export function poiCollection(
  pois: Poi[],
  lang: Lang,
): FeatureCollection<Point, { id: string; name: string; fame: number }> {
  return {
    type: 'FeatureCollection',
    features: pois.map((poi) => ({
      type: 'Feature',
      properties: { id: poi.id, name: placeName(poi, lang), fame: fameOf(poi) },
      geometry: { type: 'Point', coordinates: [poi.location.lon, poi.location.lat] },
    })),
  }
}
