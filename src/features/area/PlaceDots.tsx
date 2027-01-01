import type { MapMouseEvent } from 'maplibre-gl'
import { useEffect, useMemo } from 'react'
import { Layer, Marker, Source } from 'react-map-gl/maplibre'
import type { PoiSummary } from '@/api'
import { useMainMap } from '@/features/map'
import { useT } from '@/shared/i18n'
import { currentTheme, MAP, routeColor } from '@/shared/lib/colors'
import { nearestId, poiCollection } from './geo'

const POINTS = 'area-poi-points'
const NAMES = 'area-poi-names'
/** How far from a dot a tap still means it: a finger is wider than the dots. */
const TAP_PX = 12
/** From this zoom every place may be named; before it those in this many Wikipedias. */
const NAMES_ZOOM = 13
const KNOWN = 3
/** So few places that all of them may be named at any zoom. */
const FEW = 30

/**
 * Places as dots, small over the whole city and bigger up close, so that each can be seen without
 * merging any. The best known are named first, the others as there is room. Tapping a dot or a name
 * selects the place, tapping the map beside them clears that and calls `onMiss`. All places are
 * drawn by one layer, not one DOM marker each, so a few hundred of them stay smooth.
 */
export function PlaceDots({
  pois,
  selectedId,
  onSelect,
  onMiss,
}: {
  pois: PoiSummary[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  onMiss?: (lat: number, lon: number) => void
}) {
  const map = useMainMap()
  const { lang } = useT()
  const data = useMemo(() => poiCollection(pois, lang), [pois, lang])
  const theme = currentTheme()
  const { ground: halo, stopName } = MAP[theme]

  useEffect(() => {
    if (!map) return
    const onClick = (e: MapMouseEvent) => {
      const { x, y } = e.point
      const dots = map.queryRenderedFeatures(
        [
          [x - TAP_PX, y - TAP_PX],
          [x + TAP_PX, y + TAP_PX],
        ],
        { layers: [POINTS] },
      )
      const ids = new Set(dots.map((dot) => String(dot.properties?.id)))
      const near = pois
        .filter((poi) => ids.has(poi.id))
        .map((poi) => ({ id: poi.id, at: map.project([poi.location.lon, poi.location.lat]) }))
      const [name] = map.queryRenderedFeatures(e.point, { layers: [NAMES] })
      const id = nearestId(near, e.point) ?? (name && String(name.properties?.id))
      onSelect(id ?? null)
      if (!id) onMiss?.(e.lngLat.lat, e.lngLat.lng)
    }
    const pointer = () => {
      map.getCanvas().style.cursor = 'pointer'
    }
    const plain = () => {
      map.getCanvas().style.cursor = ''
    }
    map.on('click', onClick)
    for (const layer of [POINTS, NAMES]) {
      map.on('mouseenter', layer, pointer)
      map.on('mouseleave', layer, plain)
    }
    return () => {
      map.off('click', onClick)
      for (const layer of [POINTS, NAMES]) {
        map.off('mouseenter', layer, pointer)
        map.off('mouseleave', layer, plain)
      }
    }
  }, [map, pois, onSelect, onMiss])

  const selected = pois.find((p) => p.id === selectedId)

  return (
    <>
      <Source id="area-pois" type="geojson" data={data}>
        <Layer
          id={POINTS}
          type="circle"
          layout={{ 'circle-sort-key': ['get', 'fame'] }}
          paint={{
            'circle-color': routeColor(1, theme),
            'circle-stroke-color': halo,
            'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 11, 1, 15, 2],
            'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 4, 13, 5.5, 15, 8],
          }}
        />
        <Layer
          id={NAMES}
          type="symbol"
          layout={{
            // Over the whole city only the known ones, so that the names do not bury the dots.
            'text-field': [
              'step',
              ['zoom'],
              ['case', ['>=', ['get', 'fame'], pois.length > FEW ? KNOWN : 0], ['get', 'name'], ''],
              NAMES_ZOOM,
              ['get', 'name'],
            ],
            'text-font': ['Noto Sans Bold'],
            'text-size': 12,
            'text-max-width': 9,
            'text-padding': 6,
            // The best known place takes its room first.
            'symbol-sort-key': ['-', 0, ['get', 'fame']],
            // The side with room; a name with none is left out until the map is closer.
            'text-variable-anchor': ['left', 'right', 'top', 'bottom'],
            'text-radial-offset': 0.8,
            'text-justify': 'auto',
          }}
          paint={{
            'text-color': stopName,
            'text-halo-color': halo,
            'text-halo-width': 2,
          }}
        />
      </Source>
      {selected && (
        <Marker longitude={selected.location.lon} latitude={selected.location.lat}>
          <span className="block size-6 rounded-chip border-[3px] border-ink bg-white shadow-float" />
        </Marker>
      )}
    </>
  )
}
