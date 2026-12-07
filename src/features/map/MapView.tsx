import { setWorkerUrl } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import type { ReactNode } from 'react'
import MapGL, { NavigationControl, useMap } from 'react-map-gl/maplibre'
import { useCity } from '@/features/city'
import { env } from '@/shared/config/env'
import { useResolvedTheme } from '@/shared/lib/theme'

/**
 * MapLibre finds its worker next to its own file, which Vite's bundling moves. Hand it a
 * worker bundled by Vite instead. Call once at startup, before the map is created.
 */
export function setUpMapWorker() {
  setWorkerUrl(workerUrl)
}

const MAIN_MAP_ID = 'main'

/**
 * The one map. It lives in the app shell and is never unmounted, so moving between pages
 * never reloads tiles. Features add what they need as children (sources, layers, markers).
 */
export function MapView({ children }: { children?: ReactNode }) {
  const theme = useResolvedTheme()
  const { bounds } = useCity()
  return (
    <MapGL
      id={MAIN_MAP_ID}
      initialViewState={{
        bounds: [
          [bounds.min_lon, bounds.min_lat],
          [bounds.max_lon, bounds.max_lat],
        ],
      }}
      mapStyle={env.mapStyle[theme]}
      style={{ width: '100%', height: '100%' }}
      attributionControl={{ compact: true }}
    >
      <NavigationControl position="bottom-right" showCompass={false} />
      {children}
    </MapGL>
  )
}

/**
 * The map instance from anywhere in the app, e.g. to fly to a stop from the sidebar.
 * Undefined until the map has mounted.
 */
export function useMainMap() {
  return useMap()[MAIN_MAP_ID]
}
