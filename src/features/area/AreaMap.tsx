import { useCallback } from 'react'
import { Layer, Marker, Source } from 'react-map-gl/maplibre'
import type { CityAreaInfo, PoiSummary } from '@/api'
import { pointName, type StartPoint } from '@/features/city'
import { useT } from '@/shared/i18n'
import { currentTheme, MAP } from '@/shared/lib/colors'
import { cn } from '@/shared/lib/utils'
import { Icon } from '@/shared/ui/icon'
import { droppedPin } from './geo'
import { PlaceDots } from './PlaceDots'
import { useFitOnce } from './useFitOnce'

/**
 * A city's places as dots, with the start pin on top. Tapping a dot selects the place, tapping the
 * map moves the start pin there, and the pin can be dragged.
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
  area,
  outside,
}: {
  pois: PoiSummary[]
  start: StartPoint | null
  /** The separate end pin; null when the day returns to the start. */
  end: StartPoint | null
  /** Which pin a tap on the map moves. */
  placing: 'start' | 'end'
  selectedId: string | null
  onStart: (point: StartPoint) => void
  onEnd: (point: StartPoint) => void
  onSelect: (id: string | null) => void
  /** Where a pin may be, drawn as a dashed line with the rest dimmed. */
  area?: CityAreaInfo
  /** Which pins are where they may not be. */
  outside?: { start: boolean; end: boolean }
}) {
  const t = useT()
  const placePin = useCallback(
    (lat: number, lon: number) => {
      const pin = droppedPin(lat, lon)
      if (placing === 'end') onEnd(pin)
      else onStart(pin)
    },
    [placing, onStart, onEnd],
  )
  useFitOnce(pois, [start, end])

  return (
    <>
      {area && <Boundary area={area} />}
      <PlaceDots pois={pois} selectedId={selectedId} onSelect={onSelect} onMiss={placePin} />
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
            className={cn(
              'grid size-10 place-items-center rounded-chip border-2 border-white shadow-float',
              outside?.start ? 'bg-danger text-bg' : 'bg-ink text-on-ink',
            )}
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
            className={cn(
              'grid size-10 place-items-center rounded-chip border-2 border-white shadow-float',
              outside?.end ? 'bg-danger text-bg' : 'bg-route-b text-on-route',
            )}
          >
            <Icon name="flag" size={22} />
          </span>
        </Marker>
      )}
    </>
  )
}

/** The whole world, which the city is cut out of to dim the rest. */
const WORLD = [
  [-180, -85],
  [180, -85],
  [180, 85],
  [-180, 85],
  [-180, -85],
]

function Boundary({ area }: { area: CityAreaInfo }) {
  const { stopName: ink } = MAP[currentTheme()]
  const holes = area.boundary.coordinates.flatMap(([outer]) => (outer ? [outer] : []))
  return (
    <>
      <Source
        id="area-outside"
        type="geojson"
        data={{
          type: 'Feature',
          properties: {},
          geometry: { type: 'Polygon', coordinates: [WORLD, ...holes] },
        }}
      >
        <Layer id="area-dim" type="fill" paint={{ 'fill-color': ink, 'fill-opacity': 0.14 }} />
      </Source>
      <Source
        id="area-boundary"
        type="geojson"
        data={{ type: 'Feature', properties: {}, geometry: area.boundary }}
      >
        <Layer
          id="area-line"
          type="line"
          paint={{ 'line-color': ink, 'line-width': 2, 'line-dasharray': [3, 2] }}
        />
      </Source>
    </>
  )
}
