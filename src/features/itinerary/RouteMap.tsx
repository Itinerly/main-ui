import { useMemo } from 'react'
import { Layer, Marker, Source } from 'react-map-gl/maplibre'
import { useT } from '@/shared/i18n'
import { currentTheme, MAP, routeColor } from '@/shared/lib/colors'
import { cn } from '@/shared/lib/utils'
import { type Route, routeCoordinates, routeLine } from './model'
import { useFit } from './useFit'

/**
 * The routes on the map. The one in `selected` is drawn solid with its numbered stops; the
 * others are dotted behind it, as in the design. Stops carry their names where there is room, and
 * tapping one opens it (`openStop`). `coveredPx` is how much of the map's bottom
 * the sheet hides, so the route is fitted into what shows; on desktop the panel hides the
 * map's left side instead.
 */
export function RouteMap({
  routes,
  selected,
  coveredPx,
  onSelect,
  openStop,
  onStop,
}: {
  routes: Route[]
  selected: number
  coveredPx: number
  onSelect?: (index: number) => void
  openStop: string | null
  onStop: (id: string) => void
}) {
  const t = useT()
  const route = routes[selected]
  const points = useMemo(() => (route ? routeCoordinates(route) : []), [route])
  useFit(points, coveredPx)
  const names = useMemo(() => stopNames(route), [route])
  const { ground: halo, stopName } = MAP[currentTheme()]
  return (
    <>
      {routes.map((r, i) => {
        if (i === selected) return null
        return (
          <Source key={keyOf(r)} id={`route-${i}`} type="geojson" data={lineFeature(r)}>
            <Layer
              id={`route-${i}-dots`}
              type="line"
              layout={{ 'line-cap': 'round', 'line-join': 'round' }}
              paint={{
                'line-color': routeColor(i),
                'line-width': 3,
                'line-dasharray': [0.1, 2.2],
              }}
            />
          </Source>
        )
      })}
      {route && (
        <Source id="route-selected" type="geojson" data={lineFeature(route)}>
          <Layer
            id="route-selected-casing"
            type="line"
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{ 'line-color': halo, 'line-width': 10 }}
          />
          <Layer
            id="route-selected-line"
            type="line"
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{ 'line-color': routeColor(selected), 'line-width': 6 }}
          />
        </Source>
      )}
      {route && (
        <Source id="stop-names" type="geojson" data={names}>
          <Layer
            id="stop-names"
            type="symbol"
            layout={{
              'text-field': ['get', 'name'],
              'text-font': ['Noto Sans Bold'],
              'text-size': 13,
              'text-max-width': 9,
              // The side with room; a name with none is left out until the map is closer.
              'text-variable-anchor': ['left', 'right', 'top', 'bottom'],
              'text-radial-offset': 1.4,
              'text-justify': 'auto',
            }}
            paint={{
              'text-color': stopName,
              'text-halo-color': halo,
              'text-halo-width': 2,
            }}
          />
        </Source>
      )}
      {route?.stops.map(
        (stop) =>
          stop.position && (
            <Marker
              key={stop.id}
              longitude={stop.position[0]}
              latitude={stop.position[1]}
              // Over the pins of places next door.
              style={{ zIndex: stop.id === openStop ? 2 : 1 }}
            >
              <button
                type="button"
                aria-pressed={stop.id === openStop}
                onClick={() => onStop(stop.id)}
                aria-label={t('routes.stop', { number: stop.number, name: stop.name })}
                style={{ background: routeColor(selected) }}
                className={cn(
                  'grid size-7 place-items-center rounded-chip border-2 border-white text-[13px] font-bold text-on-route shadow-float',
                  stop.id === openStop && 'size-10 text-[17px]',
                )}
              >
                {stop.number}
              </button>
            </Marker>
          ),
      )}
      {onSelect &&
        routes.map(
          (r, i) =>
            i !== selected &&
            r.stops[0]?.position && (
              <Marker
                key={keyOf(r)}
                longitude={r.stops[0].position[0]}
                latitude={r.stops[0].position[1]}
                anchor="bottom"
              >
                <button
                  type="button"
                  aria-label={t('routes.show', { letter: String.fromCharCode(65 + i) })}
                  onClick={() => onSelect(i)}
                  style={{ background: routeColor(i) }}
                  className="grid size-7 place-items-center rounded-chip border-2 border-white text-[13px] font-bold text-on-route shadow-float"
                >
                  {String.fromCharCode(65 + i)}
                </button>
              </Marker>
            ),
        )}
    </>
  )
}

function lineFeature(route: Route) {
  return {
    type: 'Feature' as const,
    properties: {},
    geometry: { type: 'LineString' as const, coordinates: routeLine(route) },
  }
}

function stopNames(route: Route | undefined) {
  return {
    type: 'FeatureCollection' as const,
    features: (route?.stops ?? []).flatMap((stop) =>
      stop.position
        ? {
            type: 'Feature' as const,
            properties: { name: stop.name },
            geometry: { type: 'Point' as const, coordinates: stop.position },
          }
        : [],
    ),
  }
}

/** What tells a route from the others in its list. */
const keyOf = (route: Route) => route.stops.map((s) => s.id).join('-')
