import type { MapRef } from 'react-map-gl/maplibre'

export type LngLat = [number, number]

/**
 * Zoom the map so every coordinate is in view, leaving room for the phone bottom sheet, and on
 * wider screens for the place names beside markers (right) and the legend (bottom).
 */
export function fitToCoordinates(map: MapRef, coordinates: LngLat[], animate = true) {
  const [first, ...rest] = coordinates
  if (!first) return
  let [minLon, minLat] = first
  let [maxLon, maxLat] = first
  for (const [lon, lat] of rest) {
    minLon = Math.min(minLon, lon)
    maxLon = Math.max(maxLon, lon)
    minLat = Math.min(minLat, lat)
    maxLat = Math.max(maxLat, lat)
  }
  const isPhone = window.matchMedia('(max-width: 767px)').matches
  map.fitBounds(
    [
      [minLon, minLat],
      [maxLon, maxLat],
    ],
    {
      padding: isPhone
        ? { top: 60, left: 40, right: 40, bottom: window.innerHeight * 0.5 }
        : { top: 60, left: 60, right: 200, bottom: 90 },
      maxZoom: 16,
      duration: animate ? 600 : 0,
    },
  )
}

const PLACE_ZOOM = 15
/** Where a place lands above the map's centre, so its card opens below it in view. */
const PLACE_OFFSET_PX: [number, number] = [0, -180]

/** Fly to a place whose card is about to open on the map, leaving room for the card. */
export function flyToPlace(map: MapRef, position: LngLat) {
  map.flyTo({
    center: position,
    zoom: Math.max(map.getZoom(), PLACE_ZOOM),
    offset: PLACE_OFFSET_PX,
    duration: 700,
  })
}
