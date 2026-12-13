import type { FeatureCollection, Point } from 'geojson'
import { type ReactNode, useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { Layer, Popup, Source, useMap } from 'react-map-gl/maplibre'
import type { Poi } from '@/api'
import { useMapImages } from '@/features/map'
import { MAP_INK } from '@/shared/lib/colors'
import { useIsPhone } from '@/shared/lib/media'
import { useTheme } from '@/shared/lib/theme'
import { CATEGORIES, primaryCategory } from './categories'
import { DOT_ICON, iconName, POI_ICONS } from './mapIcons'
import { PoiCard, type PoiCardProps } from './PoiCard'
import { byPopularity, poiName } from './poi'

const LAYER = 'pois'
const SELECTED_LAYER = 'pois-selected'

/**
 * A place's card, open over the map at the place. A phone's map has no room for it, so there it
 * comes up from the bottom of the screen, over the sheet. Render inside <MapView>.
 */
export function PoiPopup({ poi, onClose, actions }: PoiCardProps) {
  const phone = useIsPhone()
  if (phone) {
    return createPortal(
      <div className="fixed inset-x-0 bottom-0 z-20 flex max-h-[62dvh] animate-in flex-col duration-300 slide-in-from-bottom">
        <PoiCard key={poi.id} poi={poi} onClose={onClose} actions={actions} />
      </div>,
      document.body,
    )
  }
  return (
    <Popup
      longitude={poi.location.lon}
      latitude={poi.location.lat}
      offset={22}
      maxWidth="none"
      closeButton={false}
      closeOnClick={false}
      onClose={onClose}
      // Above any HTML markers, such as a route's numbered places.
      style={{ zIndex: 10 }}
    >
      <PoiCard poi={poi} onClose={onClose} actions={actions} />
    </Popup>
  )
}

interface PoiLayerProps {
  pois: Poi[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  /** What the selected place's card offers to do. */
  cardActions?: (poi: Poi) => ReactNode
}

/** Every place as a clickable icon, with a popup for the selected one. Render inside <MapView>. */
export function PoiLayer({ pois, selectedId, onSelect, cardActions }: PoiLayerProps) {
  const ready = useMapImages(POI_ICONS)
  const theme = useTheme()
  const { current: mapRef } = useMap()

  const data = useMemo<FeatureCollection<Point>>(
    () => ({
      type: 'FeatureCollection',
      features: byPopularity(pois).map((poi, rank) => {
        const category = primaryCategory(poi.categories)
        return {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [poi.location.lon, poi.location.lat] },
          properties: {
            id: poi.id,
            name: poiName(poi),
            icon: CATEGORIES[category].mapGlyph ? iconName(category) : DOT_ICON,
            // Lower keys are placed first, so well-known places win when icons collide.
            rank,
          },
        }
      }),
    }),
    [pois],
  )

  useEffect(() => {
    const map = mapRef?.getMap()
    if (!map) return
    const layers = () => [LAYER, SELECTED_LAYER].filter((id) => map.getLayer(id))
    const onClick = (event: { point: { x: number; y: number } }) => {
      const [hit] = map.queryRenderedFeatures([event.point.x, event.point.y], { layers: layers() })
      onSelect((hit?.properties?.id as string | undefined) ?? null)
    }
    const onMove = (event: { point: { x: number; y: number } }) => {
      const hits = map.queryRenderedFeatures([event.point.x, event.point.y], { layers: layers() })
      map.getCanvas().style.cursor = hits.length > 0 ? 'pointer' : ''
    }
    map.on('click', onClick)
    map.on('mousemove', onMove)
    return () => {
      map.off('click', onClick)
      map.off('mousemove', onMove)
      map.getCanvas().style.cursor = ''
    }
  }, [mapRef, onSelect])

  const selected = selectedId ? pois.find((poi) => poi.id === selectedId) : undefined

  if (!ready) return null
  return (
    <>
      <Source id="pois" type="geojson" data={data}>
        <Layer
          id={LAYER}
          type="symbol"
          layout={{
            'icon-image': ['get', 'icon'],
            'icon-size': ['interpolate', ['linear'], ['zoom'], 11, 0.65, 15, 1],
            'icon-padding': 1,
            'symbol-sort-key': ['get', 'rank'],
            'text-field': ['step', ['zoom'], '', 15, ['get', 'name']],
            'text-font': ['Noto Sans Regular'],
            'text-size': 11,
            'text-offset': [0, 1.3],
            'text-anchor': 'top',
            'text-optional': true,
          }}
          paint={{
            'text-color': MAP_INK[theme].text,
            'text-halo-color': MAP_INK[theme].halo,
            'text-halo-width': 1.2,
          }}
        />
        <Layer
          id={SELECTED_LAYER}
          type="symbol"
          filter={['==', ['get', 'id'], selectedId ?? '']}
          layout={{
            'icon-image': ['get', 'icon'],
            'icon-size': 1.4,
            'icon-allow-overlap': true,
            'icon-ignore-placement': true,
          }}
        />
      </Source>
      {selected && (
        <PoiPopup poi={selected} onClose={() => onSelect(null)} actions={cardActions?.(selected)} />
      )}
    </>
  )
}
