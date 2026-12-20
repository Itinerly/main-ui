import type { LayerSpecification, StyleSpecification } from 'maplibre-gl'
import type { BASEMAP } from '@/shared/lib/colors'

type Palette = (typeof BASEMAP)['dark']
type Paint = Record<string, unknown>

/** Which palette colour a fill or line layer takes, judged by what it draws. */
function fillOrLine(layer: LayerSpecification & { 'source-layer'?: string }, p: Palette) {
  const id = layer.id.toLowerCase()
  switch (layer['source-layer']) {
    case 'water':
    case 'waterway':
      return p.water
    case 'park':
      return p.park
    case 'landcover':
    case 'landuse':
      return /park|wood|grass|forest|cemetery|garden|pitch/.test(id) ? p.park : p.ground
    case 'building':
      return p.building
    case 'boundary':
      return p.boundary
    case 'aeroway':
      return p.minorRoad
    case 'transportation':
      if (/dashline|pier/.test(id)) return p.ground
      if (/rail/.test(id)) return p.rail
      if (/casing/.test(id)) return p.roadCasing
      if (/minor|path|service|track/.test(id)) return p.minorRoad
      return p.majorRoad
    default:
      return null
  }
}

function recolor(layer: LayerSpecification, p: Palette): LayerSpecification {
  const paint: Paint = { ...(layer.paint as Paint | undefined) }
  if (layer.type === 'background') {
    paint['background-color'] = p.ground
    return { ...layer, paint } as LayerSpecification
  }
  if (layer.type === 'symbol') {
    if (layer.layout && 'text-field' in layer.layout) paint['text-color'] = p.label
    if ('text-halo-color' in paint) paint['text-halo-color'] = p.ground
    return { ...layer, paint } as LayerSpecification
  }
  if (layer.type !== 'fill' && layer.type !== 'line') return layer
  const color = fillOrLine(layer, p)
  if (!color) return layer
  if (layer.type === 'fill') {
    paint['fill-color'] = color
    // A texture would paint over the colour.
    delete paint['fill-pattern']
    if ('fill-outline-color' in paint) paint['fill-outline-color'] = color
  } else {
    paint['line-color'] = color
  }
  return { ...layer, paint } as LayerSpecification
}

/**
 * The basemap in the app's warm palette. Layers are matched by their OpenMapTiles
 * `source-layer` (water, park, transportation…), not by id, so a style from another
 * OpenMapTiles provider is recoloured too; layers it does not recognise are left alone.
 */
export function restyleBasemap(style: StyleSpecification, palette: Palette): StyleSpecification {
  return { ...style, layers: style.layers.map((layer) => recolor(layer, palette)) }
}
