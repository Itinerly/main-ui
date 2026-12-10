import { describe, expect, test } from 'bun:test'
import type { LayerSpecification, StyleSpecification } from 'maplibre-gl'
import { BASEMAP } from '@/shared/lib/colors'
import { restyleBasemap } from './basemap'

const layer = (id: string, type: string, sourceLayer?: string, extra = {}) =>
  ({
    id,
    type,
    ...(sourceLayer && { source: 'openmaptiles', 'source-layer': sourceLayer }),
    paint: {},
    ...extra,
  }) as LayerSpecification

const style: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [
    layer('background', 'background'),
    layer('water', 'fill', 'water'),
    layer('landcover_wood', 'fill', 'landcover', { paint: { 'fill-pattern': 'wood-pattern' } }),
    layer('highway_minor', 'line', 'transportation'),
    layer('highway_major_inner', 'line', 'transportation'),
    layer('place_city', 'symbol', 'place', {
      layout: { 'text-field': '{name}' },
      paint: { 'text-color': '#000', 'text-halo-color': '#fff' },
    }),
    layer('hillshade', 'raster'),
  ],
}

const paintOf = (s: StyleSpecification, id: string) =>
  s.layers.find((l) => l.id === id)?.paint as Record<string, unknown>

describe('restyleBasemap', () => {
  const palette = BASEMAP.dark
  const restyled = restyleBasemap(style, palette)

  test('paints ground, water and parks in the palette', () => {
    expect(paintOf(restyled, 'background')['background-color']).toBe(palette.ground)
    expect(paintOf(restyled, 'water')['fill-color']).toBe(palette.water)
    expect(paintOf(restyled, 'landcover_wood')).toEqual({ 'fill-color': palette.park })
  })

  test('tells minor streets from major roads', () => {
    expect(paintOf(restyled, 'highway_minor')['line-color']).toBe(palette.minorRoad)
    expect(paintOf(restyled, 'highway_major_inner')['line-color']).toBe(palette.majorRoad)
  })

  test('gives labels the palette ink on a ground-coloured halo', () => {
    expect(paintOf(restyled, 'place_city')).toEqual({
      'text-color': palette.label,
      'text-halo-color': palette.ground,
    })
  })

  test('leaves layers it does not know alone, and the original untouched', () => {
    expect(paintOf(restyled, 'hillshade')).toEqual({})
    expect(paintOf(style, 'water')).toEqual({})
  })
})
