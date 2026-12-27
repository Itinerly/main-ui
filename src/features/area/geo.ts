import type { FeatureCollection, Point } from 'geojson'
import type { Poi } from '@/api'
import { type City, PIN_NAME, type StartPoint } from '@/features/city'

const EARTH_RADIUS_M = 6_371_000

/** Great-circle distance in metres. */
export function distanceMeters(
  a: { lat: number; lon: number },
  b: { lat: number; lon: number },
): number {
  const rad = (deg: number) => (deg * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLon = rad(b.lon - a.lon)
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h))
}

/** The routing graph covers the city's places, so a start outside that circle cannot be planned from. */
export function isInsideCity(city: City, point: { lat: number; lon: number }): boolean {
  return distanceMeters(city.centre, point) <= city.radiusMeters
}

/** A start point the traveller dropped on the map. The name is what the later screens show. */
export function droppedPin(lat: number, lon: number): StartPoint {
  return { name: PIN_NAME, lat, lon }
}

/** The places as one GeoJSON collection, for a map layer that can draw hundreds of them. */
export function poiCollection(pois: Poi[]): FeatureCollection<Point, { id: string }> {
  return {
    type: 'FeatureCollection',
    features: pois.map((poi) => ({
      type: 'Feature',
      properties: { id: poi.id },
      geometry: { type: 'Point', coordinates: [poi.location.lon, poi.location.lat] },
    })),
  }
}
