import type { GeoJSONSource, MapMouseEvent } from 'maplibre-gl'
import { useEffect, useMemo, useRef } from 'react'
import { Layer, Marker, Source } from 'react-map-gl/maplibre'
import type { Poi } from '@/api'
import { pointName, type StartPoint } from '@/features/city'
import { type LngLat, useMainMap } from '@/features/map'
import { useT } from '@/shared/i18n'
import { currentTheme, MAP, routeColor } from '@/shared/lib/colors'
import { PANEL_PX, useDesktop } from '@/shared/lib/layout'
import { Icon } from '@/shared/ui/icon'
import { droppedPin, poiCollection } from './geo'

const POINTS = 'area-poi-points'
const CLUSTERS = 'area-poi-clusters'
/** About how much of the map's bottom the step's sheet hides. */
const SHEET_PX = 240

/**
 * A city's places as dots, with the start pin on top. Dots close together merge into a bigger
 * dot; tapping that zooms in. Tapping a dot selects the place, tapping the map moves the start
 * pin there, and the pin can be dragged. All places are drawn by one layer, not one DOM marker
 * each, so a few hundred of them stay smooth.
 */
export function AreaMap({
  pois,
  start,
  end,
  placing,
  selectedId,
  onStart,
  onEnd,
  onSelect,
}: {
  pois: Poi[]
  start: StartPoint | null
  /** The separate end pin; null when the day returns to the start. */
  end: StartPoint | null
  /** Which pin a tap on the map moves. */
  placing: 'start' | 'end'
  selectedId: string | null
  onStart: (point: StartPoint) => void
  onEnd: (point: StartPoint) => void
  onSelect: (id: string | null) => void
}) {
  const t = useT()
  const map = useMainMap()
  const data = useMemo(() => poiCollection(pois), [pois])
  const theme = currentTheme()
  const colour = routeColor(1, theme)
  const halo = MAP[theme].ground

  useEffect(() => {
    if (!map) return
    const onClick = (e: MapMouseEvent) => {
      const hit = map.queryRenderedFeatures(e.point, { layers: [POINTS, CLUSTERS] })[0]
      if (hit?.layer.id === CLUSTERS) {
        const source = map.getSource('area-pois') as GeoJSONSource | undefined
        const clusterId = hit.properties?.cluster_id as number | undefined
        if (!source || clusterId === undefined) return
        source.getClusterExpansionZoom(clusterId).then((zoom) => {
          map.easeTo({ center: e.lngLat, zoom })
        })
        return
      }
      if (hit?.layer.id === POINTS) {
        onSelect(String(hit.properties?.id))
        return
      }
      onSelect(null)
      const pin = droppedPin(e.lngLat.lat, e.lngLat.lng)
      if (placing === 'end') onEnd(pin)
      else onStart(pin)
    }
    const pointer = () => {
      map.getCanvas().style.cursor = 'pointer'
    }
    const plain = () => {
      map.getCanvas().style.cursor = ''
    }
    map.on('click', onClick)
    map.on('mouseenter', POINTS, pointer)
    map.on('mouseenter', CLUSTERS, pointer)
    map.on('mouseleave', POINTS, plain)
    map.on('mouseleave', CLUSTERS, plain)
    return () => {
      map.off('click', onClick)
      map.off('mouseenter', POINTS, pointer)
      map.off('mouseenter', CLUSTERS, pointer)
      map.off('mouseleave', POINTS, plain)
      map.off('mouseleave', CLUSTERS, plain)
    }
  }, [map, placing, onSelect, onStart, onEnd])

  const desktop = useDesktop()

  // Fit the city's places and the start pin once, into the part of the map the sheet leaves free.
  const fitted = useRef(false)
  useEffect(() => {
    if (!map || fitted.current || pois.length === 0) return
    fitted.current = true
    const points = pois.map((p) => [p.location.lon, p.location.lat] as LngLat)
    if (start) points.push([start.lon, start.lat])
    if (end) points.push([end.lon, end.lat])
    const lons = points.map(([lon]) => lon)
    const lats = points.map(([, lat]) => lat)
    map.fitBounds(
      [
        [Math.min(...lons), Math.min(...lats)],
        [Math.max(...lons), Math.max(...lats)],
      ],
      {
        padding: desktop
          ? { top: 96, left: PANEL_PX + 40, right: 40, bottom: 40 }
          : { top: 96, left: 40, right: 40, bottom: SHEET_PX + 40 },
        maxZoom: 15,
        duration: 0,
      },
    )
  }, [map, pois, start, end, desktop])

  const selected = pois.find((p) => p.id === selectedId)

  return (
    <>
      <Source
        id="area-pois"
        type="geojson"
        data={data}
        cluster
        clusterRadius={44}
        clusterMaxZoom={14}
      >
        <Layer
          id={CLUSTERS}
          type="circle"
          filter={['has', 'point_count']}
          paint={{
            'circle-color': colour,
            'circle-opacity': 0.85,
            'circle-stroke-color': halo,
            'circle-stroke-width': 2,
            'circle-radius': ['step', ['get', 'point_count'], 14, 10, 18, 40, 24],
          }}
        />
        <Layer
          id={POINTS}
          type="circle"
          filter={['!', ['has', 'point_count']]}
          paint={{
            'circle-color': colour,
            'circle-stroke-color': halo,
            'circle-stroke-width': 2,
            'circle-radius': 7,
          }}
        />
      </Source>
      {selected && (
        <Marker longitude={selected.location.lon} latitude={selected.location.lat}>
          <span className="block size-6 rounded-chip border-[3px] border-ink bg-white shadow-float" />
        </Marker>
      )}
      {start && (
        <Marker
          longitude={start.lon}
          latitude={start.lat}
          anchor="bottom"
          draggable
          onDragEnd={(e) => onStart(droppedPin(e.lngLat.lat, e.lngLat.lng))}
        >
          <span
            role="img"
            aria-label={t(end ? 'map.pinStart' : 'map.pin', {
              name: pointName(start.name, t.lang),
            })}
            className="grid size-10 place-items-center rounded-chip border-2 border-white bg-ink text-on-ink shadow-float"
          >
            <Icon name="pin" size={22} />
          </span>
        </Marker>
      )}
      {end && (
        <Marker
          longitude={end.lon}
          latitude={end.lat}
          anchor="bottom"
          draggable
          onDragEnd={(e) => onEnd(droppedPin(e.lngLat.lat, e.lngLat.lng))}
        >
          <span
            role="img"
            aria-label={t('map.pinEnd', { name: pointName(end.name, t.lang) })}
            className="grid size-10 place-items-center rounded-chip border-2 border-white bg-route-b text-on-route shadow-float"
          >
            <Icon name="flag" size={22} />
          </span>
        </Marker>
      )}
    </>
  )
}
