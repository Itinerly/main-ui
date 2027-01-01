import type { FeatureCollection, Point } from 'geojson'
import type { CityAreaInfo, PoiSummary } from '@/api'
import { PIN_NAME, type StartPoint } from '@/features/city'
import { placeName } from '@/features/places'
import type { Lang } from '@/shared/i18n'
import { distanceMeters } from '@/shared/lib/geo'

type LatLon = { lat: number; lon: number }
/** A ring of `[lon, lat]` positions, as GeoJSON has them. */
type Ring = number[][]

/** Whether a ray from the point to the east crosses the ring's outline an odd number of times. */
function isInRing(ring: Ring, { lat, lon }: LatLon): boolean {
  let inside = false
  ring.forEach(([x1 = 0, y1 = 0], i) => {
    const [x2 = 0, y2 = 0] = ring[(i + 1) % ring.length] ?? []
    if (y1 > lat !== y2 > lat && lon < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1) inside = !inside
  })
  return inside
}

/** To the nearest edge of the ring, measured on a plane touching the earth at the point. */
function metersToRing(ring: Ring, point: LatLon): number {
  const perLat = distanceMeters(point, { lat: point.lat + 1, lon: point.lon })
  const perLon = perLat * Math.cos((point.lat * Math.PI) / 180)
  const xy = ring.map(([lon = 0, lat = 0]) => [
    (lon - point.lon) * perLon,
    (lat - point.lat) * perLat,
  ])
  return Math.min(
    ...xy.map(([ax = 0, ay = 0], i) => {
      const [bx = 0, by = 0] = xy[(i + 1) % xy.length] ?? []
      const [dx, dy] = [bx - ax, by - ay]
      const length = dx * dx + dy * dy
      const t = length === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / length))
      return Math.hypot(ax + t * dx, ay + t * dy)
    }),
  )
}

/**
 * Whether a trip can start or end at the point: inside the city's boundary, or within the margin the
 * backend allows outside it.
 */
export function isWithinArea({ boundary, margin_m }: CityAreaInfo, point: LatLon): boolean {
  const polygons = boundary.coordinates
  const inside = polygons.some(
    ([outer = [], ...holes]) =>
      isInRing(outer, point) && !holes.some((hole) => isInRing(hole, point)),
  )
  return inside || polygons.flat().some((ring) => metersToRing(ring, point) <= margin_m)
}

/** The point of the city's boundary nearest to a point: where a pin outside is moved to. */
export function nearestOnBoundary({ boundary }: CityAreaInfo, point: LatLon): LatLon {
  const perLat = distanceMeters(point, { lat: point.lat + 1, lon: point.lon })
  const perLon = perLat * Math.cos((point.lat * Math.PI) / 180)
  let best = point
  let nearest = Number.POSITIVE_INFINITY
  for (const ring of boundary.coordinates.flat()) {
    ring.forEach(([alon = 0, alat = 0], i) => {
      const [blon = 0, blat = 0] = ring[(i + 1) % ring.length] ?? []
      const [ax, ay] = [(alon - point.lon) * perLon, (alat - point.lat) * perLat]
      const [dx, dy] = [(blon - alon) * perLon, (blat - alat) * perLat]
      const length = dx * dx + dy * dy
      const t = length === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / length))
      const away = Math.hypot(ax + t * dx, ay + t * dy)
      if (away < nearest) {
        nearest = away
        best = { lat: alat + t * (blat - alat), lon: alon + t * (blon - alon) }
      }
    })
  }
  return best
}

/** A start point the traveller dropped on the map. The name is what the later screens show. */
export function droppedPin(lat: number, lon: number): StartPoint {
  return { name: PIN_NAME, lat, lon }
}

/** How well known a place is: how many languages' Wikipedias have it, or about that. */
const fameOf = (poi: PoiSummary) => poi.popularity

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
  pois: PoiSummary[],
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
