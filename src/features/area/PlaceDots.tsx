import type { GeoJSONSource, MapMouseEvent } from 'maplibre-gl'
import { useEffect, useMemo } from 'react'
import { Layer, Marker, Source } from 'react-map-gl/maplibre'
import type { Poi } from '@/api'
import { useMainMap } from '@/features/map'
import { currentTheme, MAP, routeColor } from '@/shared/lib/colors'
import { poiCollection } from './geo'

const POINTS = 'area-poi-points'
const CLUSTERS = 'area-poi-clusters'

/**
 * Places as dots. Dots close together merge into a bigger dot; tapping that zooms in. Tapping a dot
 * selects the place, tapping the map beside them clears that and calls `onMiss`. All places are
 * drawn by one layer, not one DOM marker each, so a few hundred of them stay smooth.
 */
export function PlaceDots({
  pois,
  selectedId,
  onSelect,
  onMiss,
}: {
  pois: Poi[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  onMiss?: (lat: number, lon: number) => void
}) {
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
      onMiss?.(e.lngLat.lat, e.lngLat.lng)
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
  }, [map, onSelect, onMiss])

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
    </>
  )
}
