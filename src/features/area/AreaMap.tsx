import { useCallback } from 'react'
import { Marker } from 'react-map-gl/maplibre'
import type { PoiSummary } from '@/api'
import { pointName, type StartPoint } from '@/features/city'
import { useT } from '@/shared/i18n'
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
