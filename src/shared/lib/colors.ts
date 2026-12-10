/**
 * One colour per alternative, shared by the list and the map. Hues spread around the wheel so
 * routes tell apart at a glance, but softened to sit with the warm palette, and none near the
 * amber of estimated legs; the light shades are a step deeper to keep the same contrast on a
 * light map. Dark ink (`--on-color`) stays legible on every one of them.
 */
const ROUTE_COLORS = [
  { light: '#527ba3', dark: '#82a2c2' },
  { light: '#5b8862', dark: '#8bb292' },
  { light: '#ab6a56', dark: '#cc9483' },
  { light: '#7d6aa6', dark: '#a99bc9' },
  { light: '#a3657f', dark: '#c595aa' },
  { light: '#4f8783', dark: '#80b0aa' },
] as const

export type Theme = 'light' | 'dark'

/** Dark ink on a coloured fill, for SVG the map rasterises. Mirrors `--on-color` in index.css. */
export const ON_COLOR = '#151413'

/**
 * What the map paints besides the routes. MapLibre cannot read CSS variables, so these are
 * values picked to match the tokens in index.css.
 */
export const MAP_INK: Record<
  Theme,
  {
    /** Place names and other text on the map. */
    text: string
    /** Halo behind map text, and the casing under route lines: the basemap's ground. */
    halo: string
    /** Lines that were estimated rather than routed. Mirrors `--warning`. */
    estimate: string
  }
> = {
  light: { text: '#3a352f', halo: '#f3efe8', estimate: '#a8723f' },
  dark: { text: '#e2dbd0', halo: '#1c1b19', estimate: '#c2956b' },
}

/**
 * The basemap, recoloured to the app's palette (see `restyleBasemap` in features/map). Each key
 * is a kind of map feature, not a style layer, so it works for any OpenMapTiles style.
 */
export const BASEMAP: Record<
  Theme,
  {
    ground: string
    building: string
    park: string
    water: string
    minorRoad: string
    majorRoad: string
    roadCasing: string
    rail: string
    boundary: string
    label: string
  }
> = {
  light: {
    ground: '#f3efe8',
    building: '#e9e3d9',
    park: '#e3e7dc',
    water: '#cdd6da',
    minorRoad: '#fbf9f6',
    majorRoad: '#ffffff',
    roadCasing: '#e2dbcf',
    rail: '#ddd6cb',
    boundary: '#c9c1b5',
    label: '#8a8279',
  },
  dark: {
    ground: '#1c1b19',
    building: '#211f1d',
    park: '#20231f',
    water: '#1a2228',
    minorRoad: '#272523',
    majorRoad: '#2e2c29',
    roadCasing: '#232120',
    rail: '#2a2826',
    boundary: '#3a3835',
    label: '#736e67',
  },
}

export function routeColor(index: number, theme: Theme): string {
  const pair = ROUTE_COLORS[index % ROUTE_COLORS.length] ?? ROUTE_COLORS[0]
  return pair[theme]
}

/**
 * A GTFS line colour as CSS, or null. Feeds put junk in `route_color`, so anything that is
 * not six hex digits is refused rather than painted transparent.
 */
export function lineColor(raw: string | null | undefined): string | null {
  return raw && /^[0-9a-fA-F]{6}$/.test(raw) ? `#${raw}` : null
}

/** Dark or light ink, whichever stays legible on `background` (a `#rrggbb` colour). */
export function contrastingInk(background: string): string {
  const value = Number.parseInt(background.slice(1), 16)
  const luma =
    (0.299 * ((value >> 16) & 0xff) + 0.587 * ((value >> 8) & 0xff) + 0.114 * (value & 0xff)) / 255
  return luma > 0.6 ? ON_COLOR : '#ffffff'
}
