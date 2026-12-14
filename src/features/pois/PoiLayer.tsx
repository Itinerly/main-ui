import type { FeatureCollection, Point } from 'geojson'
import type { Map as MapLibreMap } from 'maplibre-gl'
import { type ReactNode, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { Layer, Popup, Source } from 'react-map-gl/maplibre'
import type { Poi } from '@/api'
import { type ScreenPoint, useMapClicks, useMapImages } from '@/features/map'
import { MAP_INK } from '@/shared/lib/colors'
import { useIsPhone } from '@/shared/lib/media'
import { useTheme } from '@/shared/lib/theme'
import { CATEGORIES, primaryCategory } from './categories'
import { DOT_ICON, iconName, POI_ICONS } from './mapIcons'
import { PoiCard, type PoiCardProps } from './PoiCard'
import { poiName } from './poi'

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

/** The id of the place drawn at a point on the map. */
function placeAt(map: MapLibreMap, { x, y }: ScreenPoint): string | null {
  const layers = [LAYER, SELECTED_LAYER].filter((id) => map.getLayer(id))
  return map.queryRenderedFeatures([x, y], { layers })[0]?.properties.id ?? null
}

interface PoiLayerProps {
  /** Best known first. */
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

  const data = useMemo<FeatureCollection<Point>>(
    () => ({
      type: 'FeatureCollection',
      features: pois.map((poi, rank) => {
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

  useMapClicks(true, {
    isOver: (map, point) => placeAt(map, point) !== null,
    onClick: (map, { point }) => onSelect(placeAt(map, point)),
  })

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
