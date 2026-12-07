/**
 * One colour per alternative, shared by the list and the map. The first three are the
 * prototype's; each has a lighter shade that stays readable on the dark map.
 */
const ROUTE_COLORS = [
  { light: '#2563eb', dark: '#6ea8ff' },
  { light: '#ea580c', dark: '#fb923c' },
  { light: '#7c3aed', dark: '#a78bfa' },
  { light: '#0d9488', dark: '#2dd4bf' },
  { light: '#db2777', dark: '#f472b6' },
  { light: '#ca8a04', dark: '#facc15' },
] as const

export type ResolvedTheme = 'light' | 'dark'

/** White ink on a coloured fill, for SVG the map rasterises. Mirrors `--on-color` in index.css. */
export const ON_COLOR = '#ffffff'

/**
 * What the map paints besides the routes. MapLibre cannot read CSS variables, so these are
 * values picked to sit with the tokens in index.css (`heading`, `background`, `card`).
 */
export const MAP_INK: Record<
  ResolvedTheme,
  { heading: string; text: string; halo: string; onRoute: string }
> = {
  light: { heading: '#08060d', text: '#3f3a46', halo: '#ffffff', onRoute: '#ffffff' },
  dark: { heading: '#f4f3f6', text: '#e5e5ea', halo: '#15151a', onRoute: '#0b1020' },
}

export function routeColor(index: number, theme: ResolvedTheme): string {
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

/** Black or white, whichever stays legible on `background` (a `#rrggbb` colour). */
export function contrastingInk(background: string): string {
  const value = Number.parseInt(background.slice(1), 16)
  const luma =
    (0.299 * ((value >> 16) & 0xff) + 0.587 * ((value >> 8) & 0xff) + 0.114 * (value & 0xff)) / 255
  return luma > 0.6 ? '#111827' : '#ffffff'
}
