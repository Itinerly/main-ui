import { useEffect } from 'react'
import { Marker, useMap } from 'react-map-gl/maplibre'
import { useDraft, usePlanner } from './store'

/** The start pin while planning: click the map or drag the pin to move it. Render inside <MapView>. */
export function StartPicker() {
  const { current: mapRef } = useMap()
  const { lat, lon } = useDraft()
  const updateDraft = usePlanner((s) => s.updateDraft)

  useEffect(() => {
    const map = mapRef?.getMap()
    if (!map) return
    const onClick = (event: { lngLat: { lat: number; lng: number } }) =>
      updateDraft({ lat: round(event.lngLat.lat), lon: round(event.lngLat.lng) })
    map.on('click', onClick)
    map.getCanvas().style.cursor = 'crosshair'
    return () => {
      map.off('click', onClick)
      map.getCanvas().style.cursor = ''
    }
  }, [mapRef, updateDraft])

  return (
    <Marker
      longitude={lon}
      latitude={lat}
      anchor="bottom"
      draggable
      onDragEnd={(event) =>
        updateDraft({ lat: round(event.lngLat.lat), lon: round(event.lngLat.lng) })
      }
    >
      <span className="relative block cursor-grab" title="Your start">
        <span className="absolute bottom-0 left-1/2 size-4 -translate-x-1/2 translate-y-1/2 animate-ping rounded-full bg-primary/40" />
        <svg
          width="30"
          height="38"
          viewBox="0 0 30 38"
          aria-hidden
          className="relative drop-shadow"
        >
          <path
            d="M15 1C7.8 1 2 6.8 2 14c0 9.5 13 23 13 23s13-13.5 13-23C28 6.8 22.2 1 15 1z"
            className="fill-primary stroke-background"
            strokeWidth="2"
          />
          <circle cx="15" cy="13.5" r="4.5" className="fill-background" />
        </svg>
      </span>
    </Marker>
  )
}

/** Five decimals is about a metre, and keeps URLs short. */
function round(value: number): number {
  return Math.round(value * 1e5) / 1e5
}
