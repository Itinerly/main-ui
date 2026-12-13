import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { type StyleSpecification, setWorkerUrl } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { type ReactNode, useEffect, useRef } from 'react'
import MapGL, { AttributionControl, useMap } from 'react-map-gl/maplibre'
import { useArea } from '@/features/area'
import { env } from '@/shared/config/env'
import { BASEMAP } from '@/shared/lib/colors'
import { useIsPhone } from '@/shared/lib/media'
import { useTheme } from '@/shared/lib/theme'
import { restyleBasemap } from './basemap'
import { fitToCoordinates } from './fit'

/**
 * MapLibre finds its worker next to its own file, which Vite's bundling moves. Hand it a
 * worker bundled by Vite instead. Call once at startup, before the map is created.
 */
export function setUpMapWorker() {
  setWorkerUrl(workerUrl)
}

const MAIN_MAP_ID = 'main'

/**
 * The basemap style for the theme, recoloured to the app's palette. The style is a third-party
 * URL, so it is fetched once per theme and recoloured here; if that fails, the map falls back to
 * the style as published.
 */
function useBasemapStyle(): { style: StyleSpecification | string | undefined; settled: boolean } {
  const theme = useTheme()
  const url = env.mapStyle[theme]
  const { data, error } = useQuery({
    queryKey: ['basemap', url, theme],
    queryFn: async ({ signal }) => {
      const response = await fetch(url, { signal })
      if (!response.ok) throw new Error(`The map style answered ${response.status}`)
      return restyleBasemap((await response.json()) as StyleSpecification, BASEMAP[theme])
    },
    staleTime: Number.POSITIVE_INFINITY,
    retry: 1,
    // Keep the old style on screen while the other theme's loads, so the map never blinks.
    placeholderData: keepPreviousData,
  })
  if (error) return { style: url, settled: true }
  return { style: data, settled: data !== undefined }
}

/**
 * Takes the map to the city when another one is picked. It comes before the features' layers, so
 * that a plan opened in that city still has the last word on what is in view.
 */
function FollowArea() {
  const { slug, bounds } = useArea()
  const { current: map } = useMap()
  const shown = useRef(slug)
  useEffect(() => {
    if (!map || shown.current === slug) return
    shown.current = slug
    fitToCoordinates(map, [
      [bounds.min_lon, bounds.min_lat],
      [bounds.max_lon, bounds.max_lat],
    ])
  }, [map, slug, bounds])
  return null
}

/**
 * The one map. It lives in the app shell and is never unmounted, so moving between pages
 * never reloads tiles. Features add what they need as children (sources, layers, markers).
 * Zoom buttons and the legend are drawn by the shell over it (`MapControls`).
 */
export function MapView({ children }: { children?: ReactNode }) {
  const { bounds } = useArea()
  const { style, settled } = useBasemapStyle()
  const phone = useIsPhone()
  if (!settled) return null
  return (
    <MapGL
      id={MAIN_MAP_ID}
      initialViewState={{
        bounds: [
          [bounds.min_lon, bounds.min_lat],
          [bounds.max_lon, bounds.max_lat],
        ],
      }}
      mapStyle={style}
      style={{ width: '100%', height: '100%' }}
      attributionControl={false}
    >
      {/* On phones it rides on the sheet's top edge (see index.css). A control keeps its corner. */}
      <AttributionControl
        key={phone ? 'phone' : 'wide'}
        position={phone ? 'bottom-right' : 'top-right'}
        compact
      />
      <FollowArea />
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
