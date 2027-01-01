import { useQuery } from '@tanstack/react-query'
import { type StyleSpecification, setWorkerUrl } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import type { ReactNode } from 'react'
import MapGL, { AttributionControl, useMap } from 'react-map-gl/maplibre'
import { env } from '@/shared/config/env'
import { currentTheme, MAP } from '@/shared/lib/colors'
import { restyleBasemap } from './basemap'

export type LngLat = [number, number]

/**
 * MapLibre finds its worker next to its own file, which Vite's bundling moves. Hand it a
 * worker bundled by Vite instead. Call once at startup, before the map is created.
 */
export function setUpMapWorker() {
  setWorkerUrl(workerUrl)
}

const MAIN_MAP_ID = 'main'

/** Just the land colour, for when the basemap cannot be had: routes still show, over it. */
function plainStyle(theme: 'light' | 'dark'): StyleSpecification {
  return {
    version: 8,
    // A style must say where letters come from before anything can be written on it.
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {},
    layers: [{ id: 'land', type: 'background', paint: { 'background-color': MAP[theme].ground } }],
  }
}

/**
 * The basemap style for the theme, recoloured to the design's palette. The style is a
 * third-party URL, fetched once and recoloured here; if that fails, the map is plain land.
 */
function useBasemapStyle(): StyleSpecification | undefined {
  const theme = currentTheme()
  const url = env.mapStyle[theme]
  const { data, error } = useQuery({
    queryKey: ['basemap', url],
    queryFn: async ({ signal }) => {
      const response = await fetch(url, { signal })
      if (!response.ok) throw new Error(`The map style answered ${response.status}`)
      return restyleBasemap((await response.json()) as StyleSpecification, MAP[theme])
    },
    staleTime: Number.POSITIVE_INFINITY,
    retry: 1,
  })
  return error ? plainStyle(theme) : data
}

/**
 * The map. Pages put what they need on it as children (sources, layers, markers). `centre` is
 * where it starts; pages that show a route fit it to the route.
 */
export function MapView({
  centre,
  bounds,
  padding,
  children,
}: {
  centre: { lat: number; lon: number }
  /** West, south, east, north: fitted to at the start instead of `centre`. */
  bounds?: [number, number, number, number]
  /** Room left around `bounds` for what lies over the map. */
  padding?: { top: number; right: number; bottom: number; left: number }
  children?: ReactNode
}) {
  const style = useBasemapStyle()
  if (!style) return <div className="size-full bg-surface" />
  return (
    <MapGL
      id={MAIN_MAP_ID}
      initialViewState={
        bounds
          ? { bounds, fitBoundsOptions: { padding } }
          : { latitude: centre.lat, longitude: centre.lon, zoom: 13 }
      }
      mapStyle={style}
      style={{ width: '100%', height: '100%' }}
      attributionControl={false}
    >
      <AttributionControl position="top-right" compact={false} />
      {children}
    </MapGL>
  )
}

/** The map instance from anywhere inside `MapView`. Undefined until the map has mounted. */
export function useMainMap() {
  return useMap()[MAIN_MAP_ID]
}
