import type { MapRef } from 'react-map-gl/maplibre'
import type { Area } from '@/api'
import { isPhone } from '@/shared/lib/media'

export type LngLat = [number, number]

/** An area's south-west and north-east corners. */
export const cornersOf = (bounds: Area['bounds']): [LngLat, LngLat] => [
  [bounds.min_lon, bounds.min_lat],
  [bounds.max_lon, bounds.max_lat],
]

/** How close the map comes to a stop that is opened. */
export const STOP_ZOOM = 15

/** How much of the map's bottom the phone's sheet covers. The shell keeps it up to date. */
let coveredPx = 0
export function setMapCovered(px: number) {
  coveredPx = px
}

/** Whether the map is wide enough to name every place of a route beside its marker. */
export const hasRoomForNames = (map: MapRef) => map.getContainer().clientWidth >= 700 && !isPhone()

/** What the buttons, the legend and the phone's sheet take up along the map's edges. */
const edgesPx = () =>
  isPhone()
    ? // Beside the buttons that float in the top corners, not under them.
      { top: 40, left: 64, right: 64, bottom: coveredPx + 44 }
    : { top: 60, left: 60, right: 60, bottom: 90 }

/** Whether a point is on the screen now, with nothing over it. */
export function isInSight(map: MapRef, position: LngLat): boolean {
  const { x, y } = map.project(position)
  const { clientWidth, clientHeight } = map.getContainer()
  const { top, left, right, bottom } = edgesPx()
  // What was fitted to the map lies on these very edges, give or take a rounding.
  return (
    x >= left - 1 && x <= clientWidth - right + 1 && y >= top - 1 && y <= clientHeight - bottom + 1
  )
}

/**
 * Zoom the map so every coordinate is in view, above the phone's sheet, and on wider screens
 * leaving room for the place names beside markers (right) and the legend (bottom).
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
  map.fitBounds(
    [
      [minLon, minLat],
      [maxLon, maxLat],
    ],
    {
      padding: hasRoomForNames(map) ? { ...edgesPx(), right: 200 } : edgesPx(),
      maxZoom: 16,
      duration: animate ? 400 : 0,
    },
  )
}

/** Move to a point, to the middle of the part of the map that can be seen. */
export function centreOn(map: MapRef, position: LngLat, minZoom = 0) {
  map.easeTo({
    center: position,
    zoom: Math.max(map.getZoom(), minZoom),
    offset: [0, -coveredPx / 2],
    duration: 350,
  })
}

/** Where a place lands above the map's centre, so its card opens below it in view. */
const PLACE_OFFSET_PX = -180
/** But never closer to the map's top than this, however low the window. */
const PLACE_TOP_PX = 60
/** The same on phones, where the card covers the bottom of the screen: a part of the map's height. */
const PHONE_PLACE_OFFSET = -0.31

/** Fly to a place whose card is about to open on the map, leaving room for the card. */
export function flyToPlace(map: MapRef, position: LngLat) {
  const { clientHeight } = map.getContainer()
  const offsetY = isPhone()
    ? PHONE_PLACE_OFFSET * clientHeight
    : Math.max(PLACE_OFFSET_PX, PLACE_TOP_PX - clientHeight / 2)
  map.flyTo({
    center: position,
    zoom: Math.max(map.getZoom(), STOP_ZOOM),
    offset: [0, offsetY],
    duration: 700,
  })
}
