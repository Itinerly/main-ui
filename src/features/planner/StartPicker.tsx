import { useEffect, useState } from 'react'
import { Marker, useMap } from 'react-map-gl/maplibre'
import { cn } from '@/shared/lib/utils'
import { useDraft, usePlanner } from './store'

/** A light dot with a dark ring and a soft halo. The halo pulses while the plan solves. */
function StartDot({ pulsing = false }: { pulsing?: boolean }) {
  return (
    <span className="relative grid size-[60px] place-items-center" title="Your start">
      <span
        className={cn(
          'absolute size-11 rounded-full bg-foreground/12',
          pulsing && 'animate-pin-pulse',
        )}
      />
      <span className="relative size-[22px] rounded-full border-4 border-panel bg-foreground shadow-[0_0_0_1.5px_color-mix(in_srgb,var(--foreground)_50%,transparent)]" />
    </span>
  )
}

/** Where a shown plan starts. Render inside <MapView>. */
export function StartPin({ lat, lon, pulsing }: { lat: number; lon: number; pulsing: boolean }) {
  return (
    <Marker longitude={lon} latitude={lat} anchor="center" style={{ pointerEvents: 'none' }}>
      <StartDot pulsing={pulsing} />
    </Marker>
  )
}

/**
 * The start pin while planning: drag it, or double-click the map to move it there (a single
 * click does nothing, so panning around never moves it by accident). The map keeps its grab
 * cursor; the pin shows a pointer, and the closed hand while it is dragged. Render inside
 * <MapView>.
 */
export function StartPicker() {
  const { current: mapRef } = useMap()
  const { lat, lon } = useDraft()
  const updateDraft = usePlanner((s) => s.updateDraft)
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    const map = mapRef?.getMap()
    if (!map) return
    // Double-click moves the start instead of zooming in, while the form is open.
    map.doubleClickZoom.disable()
    const onDoubleClick = (event: { lngLat: { lat: number; lng: number } }) =>
      updateDraft({ lat: round(event.lngLat.lat), lon: round(event.lngLat.lng) })
    map.on('dblclick', onDoubleClick)
    return () => {
      map.off('dblclick', onDoubleClick)
      map.doubleClickZoom.enable()
    }
  }, [mapRef, updateDraft])

  // The hand stays closed even where the cursor runs ahead of the pin.
  useEffect(() => {
    if (!dragging) return
    document.body.style.cursor = 'grabbing'
    return () => {
      document.body.style.cursor = ''
    }
  }, [dragging])

  return (
    <Marker
      longitude={lon}
      latitude={lat}
      anchor="center"
      draggable
      onDragStart={() => setDragging(true)}
      onDragEnd={(event) => {
        setDragging(false)
        updateDraft({ lat: round(event.lngLat.lat), lon: round(event.lngLat.lng) })
      }}
    >
      <span className={cn('block', dragging ? 'cursor-grabbing' : 'cursor-pointer')}>
        <StartDot />
      </span>
    </Marker>
  )
}

/** Five decimals is about a metre, and keeps URLs short. */
function round(value: number): number {
  return Math.round(value * 1e5) / 1e5
}
