import type { FeatureCollection, LineString } from 'geojson'
import type { ExpressionSpecification, Map as MapLibreMap } from 'maplibre-gl'
import { useMemo } from 'react'
import { Layer, Source } from 'react-map-gl/maplibre'
import type { ScreenPoint } from '@/features/map'
import { MAP_INK, otherDayColor, routeColor, type Theme } from '@/shared/lib/colors'
import { useTheme } from '@/shared/lib/theme'
import type { Alternative } from './model'

const SOURCE = 'plan-lines'
/** The layers of the routes, or of the open day of an open one, and of its other days. */
const FRONT = 'plan'
const BEHIND = 'plan-behind'
const LINE_LAYERS = [FRONT, BEHIND].flatMap((id) => [`${id}-ride`, `${id}-walk`, `${id}-estimate`])
/** How close the cursor must be to a line to count as hovering it. */
export const HIT_RADIUS_PX = 12
const LINE_WIDTH_PX = 4.5
const FADED_LINE_WIDTH_PX = 3.5
/** A wider line in the ground's colour under each route, so it reads on any street. */
const CASING_WIDTH_PX = 9
const FADED_CASING_WIDTH_PX = 7
const FADED_OPACITY = 0.5

interface LineProperties {
  /** The route's id. */
  alt: string
  day: number
  color: string
  kind: 'walk' | 'ride' | 'estimate'
}

/** The drawn lines within `radiusPx` of a point on the map, topmost first. */
export function linesAt(
  map: MapLibreMap,
  { x, y }: ScreenPoint,
  radiusPx: number,
): LineProperties[] {
  return map
    .queryRenderedFeatures(
      [
        [x - radiusPx, y - radiusPx],
        [x + radiusPx, y + radiusPx],
      ],
      { layers: LINE_LAYERS.filter((id) => map.getLayer(id)) },
    )
    .map((line) => line.properties as LineProperties)
}

function linesOf(routes: Alternative[], day: number | null, theme: Theme) {
  const lines: FeatureCollection<LineString, LineProperties> = {
    type: 'FeatureCollection',
    features: [],
  }
  for (const route of routes) {
    const color = routeColor(route.number - 1, theme)
    for (const [i, { hops }] of route.days.entries()) {
      if (day !== null && day !== i) continue
      for (const { path, estimated, mode } of hops.flatMap((hop) => hop.legs)) {
        if (path.length < 2) continue
        lines.features.push({
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: path },
          properties: { alt: route.id, day: i, color, kind: estimated ? 'estimate' : mode },
        })
      }
    }
  }
  return lines
}

interface LineLayersProps {
  id: string
  /** Which lines to draw. */
  filter: ExpressionSpecification | boolean
  color: ExpressionSpecification | string
  estimateColor: string
  opacity: ExpressionSpecification | number
  width: ExpressionSpecification | number
  casingWidth: ExpressionSpecification | number
  /** Lines with a higher key are drawn over the others. */
  sortKey: ExpressionSpecification | number
}

/** Lines over their casing: dashed for walks, solid for rides, dotted where estimated. */
function LineLayers({
  id,
  filter,
  color,
  estimateColor,
  opacity,
  width,
  casingWidth,
  sortKey,
}: LineLayersProps) {
  const casingColor = MAP_INK[useTheme()].halo
  const round = { 'line-cap': 'round', 'line-join': 'round', 'line-sort-key': sortKey } as const
  const line = { 'line-color': color, 'line-width': width, 'line-opacity': opacity }
  const ofKind = (kind: LineProperties['kind']): ExpressionSpecification => [
    'all',
    filter,
    ['==', ['get', 'kind'], kind],
  ]
  return (
    <>
      <Layer
        id={`${id}-casing`}
        type="line"
        source={SOURCE}
        filter={filter}
        layout={round}
        paint={{ 'line-color': casingColor, 'line-width': casingWidth, 'line-opacity': opacity }}
      />
      <Layer
        id={`${id}-walk`}
        type="line"
        source={SOURCE}
        filter={ofKind('walk')}
        layout={round}
        paint={{ ...line, 'line-dasharray': [1, 2] }}
      />
      <Layer
        id={`${id}-ride`}
        type="line"
        source={SOURCE}
        filter={ofKind('ride')}
        layout={round}
        paint={line}
      />
      <Layer
        id={`${id}-estimate`}
        type="line"
        source={SOURCE}
        filter={ofKind('estimate')}
        layout={round}
        paint={{ ...line, 'line-color': estimateColor, 'line-dasharray': [0, 2] }}
      />
    </>
  )
}

interface RouteLinesProps {
  routes: Alternative[]
  /** The only day to draw, or null for all of them. */
  day: number | null
  /** The route to light up, the others fading, or null to draw all the same. */
  litId: string | null
  /** On an open route, the day that has its colour, over the others in grey. */
  openDay: number | null
}

/**
 * The routes as coloured lines over a casing. The lit route and the open day are style changes, not
 * a redraw: they go into paint expressions and filters, and the line data only changes when the
 * routes do.
 */
export function RouteLines({ routes, day, litId, openDay }: RouteLinesProps) {
  const theme = useTheme()
  const lines = useMemo(() => linesOf(routes, day, theme), [routes, day, theme])
  const otherDay = otherDayColor(routeColor((routes[0]?.number ?? 1) - 1, theme), theme)
  const isOpenDay: ExpressionSpecification = ['==', ['get', 'day'], openDay]
  const isLit: ExpressionSpecification = ['==', ['get', 'alt'], litId]
  const pick = (lit: number, faded: number): ExpressionSpecification | number =>
    litId === null ? lit : ['case', isLit, lit, faded]

  return (
    <Source id={SOURCE} type="geojson" data={lines}>
      {/* Both are always there, if empty: a layer added later would land on top. */}
      <LineLayers
        id={BEHIND}
        filter={openDay === null ? false : ['!', isOpenDay]}
        color={otherDay}
        estimateColor={otherDay}
        opacity={1}
        width={LINE_WIDTH_PX}
        casingWidth={CASING_WIDTH_PX}
        sortKey={0}
      />
      <LineLayers
        id={FRONT}
        filter={openDay === null ? true : isOpenDay}
        color={['get', 'color']}
        estimateColor={MAP_INK[theme].estimate}
        opacity={pick(1, FADED_OPACITY)}
        width={pick(LINE_WIDTH_PX, FADED_LINE_WIDTH_PX)}
        casingWidth={pick(CASING_WIDTH_PX, FADED_CASING_WIDTH_PX)}
        sortKey={pick(1, 0)}
      />
    </Source>
  )
}
