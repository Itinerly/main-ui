import type { MapRef } from 'react-map-gl/maplibre'

export type LngLat = [number, number]

/** Zoom the map so every coordinate is in view, leaving room for the phone bottom sheet. */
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
      padding: { top: 60, left: 60, right: 60, bottom: isPhone ? window.innerHeight * 0.5 : 60 },
      maxZoom: 16,
      duration: animate ? 600 : 0,
    },
  )
}
