import type { Map as MapLibreMap, MapMouseEvent } from 'maplibre-gl'
import { useEffect, useEffectEvent } from 'react'
import { useMap } from 'react-map-gl/maplibre'

export interface ScreenPoint {
  x: number
  y: number
}

/** Whether an event on the map is a marker's own: it reaches the map too. */
export const isOnMarker = ({ originalEvent: { target } }: { originalEvent: Event }) =>
  target instanceof Element && target.closest('.maplibregl-marker') !== null

interface MapClicks {
  /** Whether a click at a point would do something, so that the cursor says so. */
  isOver: (map: MapLibreMap, point: ScreenPoint) => boolean
  onClick: (map: MapLibreMap, event: MapMouseEvent) => void
}

/** Clicks on what a layer draws, while `enabled`. Call from inside <MapView>. */
export function useMapClicks(enabled: boolean, clicks: MapClicks) {
  const { current: mapRef } = useMap()
  const isOver = useEffectEvent(clicks.isOver)
  const click = useEffectEvent(clicks.onClick)
  useEffect(() => {
    const map = mapRef?.getMap()
    if (!map || !enabled) return
    const onMove = ({ point }: MapMouseEvent) => {
      map.getCanvas().style.cursor = isOver(map, point) ? 'pointer' : ''
    }
    const onClick = (event: MapMouseEvent) => click(map, event)
    map.on('mousemove', onMove)
    map.on('click', onClick)
    return () => {
      map.off('mousemove', onMove)
      map.off('click', onClick)
      map.getCanvas().style.cursor = ''
    }
  }, [mapRef, enabled])
}
