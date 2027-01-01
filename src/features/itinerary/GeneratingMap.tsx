import type { GeoJSONSource, Map as MapLibre } from 'maplibre-gl'
import { useEffect, useMemo } from 'react'
import { Layer, Marker, Source } from 'react-map-gl/maplibre'
import type { PoiSummary } from '@/api'
import { type LngLat, useMainMap } from '@/features/map'
import { currentTheme, MAP, routeColor } from '@/shared/lib/colors'
import { Icon } from '@/shared/ui/icon'
import { candidates, partOf, sketchStops } from './sketch'
import { buildStreets, wayBetween } from './streets'
import { useFit } from './useFit'

const SOURCE = 'sketch-lines'
const EMPTY = { type: 'FeatureCollection' as const, features: [] }
/** Three lines at once, one in each route's colour, each a third of a round behind the last. */
const LINES = [0, 1, 2]
const ROUND_MS = 6000
/** The share of a round spent drawing; the rest it stands, fading out. */
const DRAWING = 0.7

/** What the basemap draws as roads but nobody walks or rides a bus along. */
const NOT_STREETS = /rail|transit|ferry|motorway|construction|aerialway|raceway|pier/

/** The streets in the tiles the map has loaded. A basemap without them gives none. */
function streetLines(map: MapLibre): LngLat[][] {
  return Object.entries(map.getStyle().sources)
    .filter(([, source]) => source.type === 'vector')
    .flatMap(([id]) => map.querySourceFeatures(id, { sourceLayer: 'transportation' }))
    .filter((feature) => !NOT_STREETS.test(String(feature.properties.class)))
    .flatMap(({ geometry }) => {
      if (geometry.type === 'LineString') return [geometry.coordinates as LngLat[]]
      return geometry.type === 'MultiLineString' ? (geometry.coordinates as LngLat[][]) : []
    })
}

/** `lineOf(round)` is the whole route a round draws. */
function frame(lineOf: (round: number) => LngLat[], elapsedMs: number) {
  return {
    type: 'FeatureCollection' as const,
    features: LINES.flatMap((i) => {
      const at = elapsedMs / ROUND_MS - i / LINES.length
      if (at < 0) return []
      const round = Math.floor(at)
      const phase = at - round
      const coordinates = partOf(lineOf(round * LINES.length + i), phase / DRAWING)
      if (coordinates.length < 2) return []
      return {
        type: 'Feature' as const,
        properties: {
          color: routeColor(i),
          opacity: phase < DRAWING ? 1 : (1 - phase) / (1 - DRAWING),
        },
        geometry: { type: 'LineString' as const, coordinates },
      }
    }),
  }
}

/** The map while routes are being built: routes finding their way along the city's streets. */
export function GeneratingMap({
  pois,
  categories,
  start,
  end,
  coveredPx,
}: {
  pois: PoiSummary[]
  /** What the traveller likes, in the backend's categories. */
  categories: string[]
  start: LngLat
  end: LngLat
  coveredPx: number
}) {
  const map = useMainMap()
  // Coordinates, not the arrays they come in, which are new on every render.
  const [startLon, startLat] = start
  const [endLon, endLat] = end
  const kinds = categories.join()
  const places = useMemo(
    () => candidates(pois, [startLon, startLat], kinds ? kinds.split(',') : []),
    [pois, startLon, startLat, kinds],
  )
  const around = useMemo<LngLat[]>(
    () => [[startLon, startLat], [endLon, endLat], ...places],
    [places, startLon, startLat, endLon, endLat],
  )
  useFit(around, coveredPx)

  useEffect(() => {
    // The places stay on the map without the movement; the sheet's bar still tells the time.
    if (!map || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let next = 0
    // Once the map has settled, so that the tiles with the streets are there.
    const begin = () => {
      const streets = buildStreets(streetLines(map.getMap()))
      if (!streets || places.length === 0) return
      map.off('idle', begin)
      const drawn = new Map<number, LngLat[]>()
      const lineOf = (round: number) => {
        const known = drawn.get(round)
        if (known) return known
        const stops = sketchStops(places, [startLon, startLat], [endLon, endLat], round)
        const line = stops
          .slice(1)
          .flatMap((stop, i) => wayBetween(streets, stops[i] as LngLat, stop))
        drawn.set(round, line)
        return line
      }
      const startedAt = performance.now()
      next = requestAnimationFrame(function draw(now) {
        const source = map.getSource(SOURCE) as GeoJSONSource | undefined
        source?.setData(frame(lineOf, Math.max(0, now - startedAt)))
        next = requestAnimationFrame(draw)
      })
    }
    map.on('idle', begin)
    return () => {
      map.off('idle', begin)
      cancelAnimationFrame(next)
    }
  }, [map, places, startLon, startLat, endLon, endLat])

  const dots = useMemo(
    () => ({
      type: 'Feature' as const,
      properties: {},
      geometry: { type: 'MultiPoint' as const, coordinates: places },
    }),
    [places],
  )
  const theme = currentTheme()
  return (
    <>
      <Source id={SOURCE} type="geojson" data={EMPTY}>
        <Layer
          id="sketch-lines"
          type="line"
          layout={{ 'line-cap': 'round', 'line-join': 'round' }}
          paint={{
            'line-color': ['get', 'color'],
            'line-opacity': ['get', 'opacity'],
            'line-width': 4,
          }}
        />
      </Source>
      <Source id="sketch-places" type="geojson" data={dots}>
        <Layer
          id="sketch-places"
          type="circle"
          paint={{
            'circle-color': MAP[theme].label,
            'circle-stroke-color': MAP[theme].ground,
            'circle-stroke-width': 2,
            'circle-radius': 5,
          }}
        />
      </Source>
      <Marker longitude={startLon} latitude={startLat} anchor="bottom">
        <span
          aria-hidden
          className="grid size-10 place-items-center rounded-chip border-2 border-white bg-ink text-on-ink shadow-float"
        >
          <Icon name="pin" size={22} />
        </span>
      </Marker>
    </>
  )
}
