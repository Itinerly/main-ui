import { useEffect } from 'react'
import { Layer, Marker, Source } from 'react-map-gl/maplibre'
import { type LngLat, useMainMap } from '@/features/map'
import { useT } from '@/shared/i18n'
import { currentTheme, MAP, routeColor } from '@/shared/lib/colors'
import { PANEL_PX, useDesktop } from '@/shared/lib/layout'
import { type Route, routeCoordinates, routeLine } from './model'

/**
 * The routes on the map. The one in `selected` is drawn solid with its numbered stops; the
 * others are dotted behind it, as in the design. `coveredPx` is how much of the map's bottom
 * the sheet hides, so the route is fitted into what shows; on desktop the panel hides the
 * map's left side instead.
 */
export function RouteMap({
  routes,
  selected,
  coveredPx,
  onSelect,
}: {
  routes: Route[]
  selected: number
  coveredPx: number
  onSelect?: (index: number) => void
}) {
  const t = useT()
  const map = useMainMap()
  const route = routes[selected]
  const desktop = useDesktop()

  useEffect(() => {
    if (!map || !route) return
    const points = routeCoordinates(route)
    const lons = points.map(([lon]) => lon)
    const lats = points.map(([, lat]) => lat)
    if (points.length === 0) return
    const bounds: [LngLat, LngLat] = [
      [Math.min(...lons), Math.min(...lats)],
      [Math.max(...lons), Math.max(...lats)],
    ]
    map.fitBounds(bounds, {
      padding: desktop
        ? { top: 80, left: PANEL_PX + 48, right: 48, bottom: 48 }
        : { top: 110, left: 48, right: 48, bottom: coveredPx + 48 },
      maxZoom: 16,
      duration: 600,
    })
  }, [map, route, coveredPx, desktop])

  const halo = MAP[currentTheme()].ground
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
      {route?.stops.map(
        (stop) =>
          stop.position && (
            <Marker key={stop.id} longitude={stop.position[0]} latitude={stop.position[1]}>
              <span
                role="img"
                aria-label={t('routes.stop', { number: stop.number, name: stop.name })}
                style={{ background: routeColor(selected) }}
                className="grid size-7 place-items-center rounded-chip border-2 border-white text-[13px] font-bold text-on-route shadow-float"
              >
                {stop.number}
              </span>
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

/** What tells a route from the others in its list. */
const keyOf = (route: Route) => route.stops.map((s) => s.id).join('-')
