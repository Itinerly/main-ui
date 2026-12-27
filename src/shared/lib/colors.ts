/**
 * One colour per route, shared by the list and the map. MapLibre cannot read CSS variables, so
 * these are the values of `--route-a/b/c` in styles/index.css, for both themes.
 */
type Theme = 'light' | 'dark'

const ROUTE_COLORS = {
  light: ['#2743d6', '#c2410c', '#007a6a'],
  dark: ['#8ea2ff', '#ff9a5c', '#3fd1bd'],
} as const

/** The device's theme, now. */
export function currentTheme(): Theme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/** `0` for the first route (A), `1` for the next. The design shows three routes; more repeat. */
export function routeColor(index: number, theme: Theme = currentTheme()): string {
  const colors = ROUTE_COLORS[theme]
  return colors[index % colors.length] as string
}

/**
 * What the map paints besides the routes: the design's map tokens (land, water, park, road),
 * and the shades they imply for what the basemap also draws.
 */
export const MAP: Record<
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
    /** Names of the route's own stops, which must read over its line: `--ink`. */
    stopName: string
  }
> = {
  light: {
    ground: '#ecefe8',
    building: '#e2e6dc',
    park: '#d2e7c6',
    water: '#c3daf2',
    minorRoad: '#ffffff',
    majorRoad: '#ffffff',
    roadCasing: '#dfe3d8',
    rail: '#d3d7cc',
    boundary: '#b9beb0',
    label: '#636368',
    stopName: '#1d1d1f',
  },
  dark: {
    ground: '#16191d',
    building: '#1b1f24',
    park: '#14301f',
    water: '#0c2740',
    minorRoad: '#30343a',
    majorRoad: '#3a3f46',
    roadCasing: '#1f2328',
    rail: '#2a2f35',
    boundary: '#3d4249',
    label: '#a1a1a6',
    stopName: '#f5f5f7',
  },
}
