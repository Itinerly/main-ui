import type { StyleSpecification } from 'maplibre-gl'
import type { Area } from '@/api'
import { env } from '@/shared/config/env'
import type { LngLat } from './fit'

type Bounds = Area['bounds']

/** The zooms saved for the whole city, where the map starts, and the closer ones for the route. */
const CITY_ZOOMS = [9, 10, 11]
const ROUTE_ZOOMS = [12, 13, 14]

/** How far around a point is saved, in tiles: what a phone shows with the point in the middle. */
const MARGIN_TILES = 0.4

/** The characters saved for the map's names, as fonts are cut: Latin, with its accents. */
const GLYPH_RANGES = ['0-255', '256-511']

const PARALLEL_FETCHES = 4

/** Where a point is in the grid of tiles of a zoom. Its whole parts name the tile. */
function inTiles([lon, lat]: LngLat, zoom: number): [x: number, y: number] {
  const across = 2 ** zoom
  const mercator = Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI
  return [((lon + 180) / 360) * across, ((1 - mercator) / 2) * across]
}

/** The tiles that cover the city from afar and the surroundings of the points up close: `z/x/y`. */
function tilesToSave(city: Bounds, points: LngLat[]): Set<string> {
  const tiles = new Set<string>()
  const add = (zoom: number, [left, top]: number[], [right, bottom]: number[]) => {
    for (let x = Math.floor(left as number); x <= (right as number); x++)
      for (let y = Math.floor(top as number); y <= (bottom as number); y++)
        tiles.add(`${zoom}/${x}/${y}`)
  }
  for (const zoom of CITY_ZOOMS)
    add(
      zoom,
      inTiles([city.min_lon, city.max_lat], zoom),
      inTiles([city.max_lon, city.min_lat], zoom),
    )
  for (const zoom of ROUTE_ZOOMS)
    for (const point of points) {
      const [x, y] = inTiles(point, zoom)
      add(zoom, [x - MARGIN_TILES, y - MARGIN_TILES], [x + MARGIN_TILES, y + MARGIN_TILES])
    }
  return tiles
}

/** The names of the fonts the style writes with. */
function fontsOf({ layers }: StyleSpecification): string[] {
  const fonts = layers.flatMap((layer) => {
    const font = layer.type === 'symbol' ? layer.layout?.['text-font'] : undefined
    return Array.isArray(font) ? [font.join(',')] : []
  })
  return [...new Set(fonts)]
}

/** Everything the map needs, besides its style, to draw the tiles. */
async function filesOf(style: StyleSpecification, saved: Set<string>, signal: AbortSignal) {
  const files: string[] = []
  if (typeof style.sprite === 'string') {
    const sprite = devicePixelRatio > 1 ? `${style.sprite}@2x` : style.sprite
    files.push(`${sprite}.json`, `${sprite}.png`)
  }
  for (const font of fontsOf(style))
    for (const range of GLYPH_RANGES)
      if (style.glyphs)
        files.push(
          style.glyphs.replace('{fontstack}', encodeURIComponent(font)).replace('{range}', range),
        )
  for (const source of Object.values(style.sources)) {
    if (source.type !== 'vector' || !source.url) continue
    const { tiles, maxzoom } = (await (await fetch(source.url, { signal })).json()) as {
      tiles: string[]
      maxzoom: number
    }
    for (const tile of saved) {
      const [z, x, y] = tile.split('/') as [string, string, string]
      if (Number(z) > maxzoom) continue
      files.push(tiles[0]?.replace('{z}', z).replace('{x}', x).replace('{y}', y) as string)
    }
  }
  return files
}

/**
 * Saves the map of the city, and up close around the points, in both themes, for when there is no
 * connection. It only asks for the files: the service worker keeps every one that passes through it
 * (`pwa.config.ts`). What cannot be had is left out.
 */
export async function saveMap(city: Bounds, points: LngLat[], signal: AbortSignal) {
  const styles = await Promise.all(
    Object.values(env.mapStyle).map(
      async (url) => (await (await fetch(url, { signal })).json()) as StyleSpecification,
    ),
  )
  const saved = tilesToSave(city, points)
  const lists = await Promise.all(styles.map((style) => filesOf(style, saved, signal)))
  const files = [...new Set(lists.flat())]
  const fetchRest = async () => {
    for (let url = files.shift(); url && !signal.aborted; url = files.shift())
      // After the map on screen, which needs the connection now.
      await fetch(url, { signal, priority: 'low' })
        .then((response) => response.arrayBuffer())
        .catch(() => undefined)
  }
  await Promise.all(Array.from({ length: PARALLEL_FETCHES }, fetchRest))
}
