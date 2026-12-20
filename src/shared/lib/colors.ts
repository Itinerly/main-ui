/**
 * One colour per alternative, shared by the list and the map. Hues spread around the wheel so
 * routes tell apart at a glance, but softened to sit with the warm palette, and none near the
 * amber of estimated legs; the light shades are a step deeper to keep the same contrast on a
 * light map. Dark ink (`--on-color`) stays legible on every one of them. No shade can carry dark ink
 * and also be legible as text on a light panel, so there the text has a deeper one (`lightText`).
 */
const ROUTE_COLORS = [
  { light: '#5782ac', lightText: '#4c7298', dark: '#82a2c2' },
  { light: '#5b8962', lightText: '#517857', dark: '#8bb292' },
  { light: '#b06d59', lightText: '#9c604e', dark: '#cc9483' },
  { light: '#8874b5', lightText: '#77659f', dark: '#a99bc9' },
  { light: '#ac6b86', lightText: '#975d75', dark: '#c595aa' },
  { light: '#4f8884', lightText: '#467774', dark: '#80b0aa' },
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
  light: { text: '#3a352f', halo: '#f3efe8', estimate: '#8e6035' },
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

/** A route's colour for text on the panel, such as its name. */
export function routeTextColor(index: number, theme: Theme): string {
  const shades = ROUTE_COLORS[index % ROUTE_COLORS.length] ?? ROUTE_COLORS[0]
  return theme === 'light' ? shades.lightText : shades.dark
}

/** What the days of an open trip that are not shown fade to, and how much colour they keep. */
const OTHER_DAY_GREY: Record<Theme, string> = { light: '#9a9389', dark: '#64605a' }
const OTHER_DAY_TINT = 0.25

/** The colour of an open route's other days: grey, with a tint of the route's own colour. */
export function otherDayColor(color: string, theme: Theme): string {
  const channel = (from: number) => {
    const [own, grey] = [color, OTHER_DAY_GREY[theme]].map((hex) =>
      Number.parseInt(hex.slice(from, from + 2), 16),
    ) as [number, number]
    return Math.round(grey + (own - grey) * OTHER_DAY_TINT)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${channel(1)}${channel(3)}${channel(5)}`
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
