import { z } from 'zod'

/**
 * Every setting the app reads, checked once at startup. Defaults match .env.example,
 * so a fresh clone runs with no .env at all.
 */
const schema = z.object({
  VITE_API_URL: z.string().default('/api'),
  VITE_TURNSTILE_SITE_KEY: z.string().default(''),
  VITE_PERSONALIZATION: z.enum(['', 'false', 'true']).default(''),
  VITE_GOOGLE_MAPS_KEY: z.string().default(''),
  VITE_MAP_STYLE_LIGHT: z.url().default('https://tiles.openfreemap.org/styles/positron'),
  VITE_MAP_STYLE_DARK: z.url().default('https://tiles.openfreemap.org/styles/dark'),
})

const raw = schema.parse(import.meta.env ?? {})

export const env = {
  apiUrl: raw.VITE_API_URL,
  turnstileSiteKey: raw.VITE_TURNSTILE_SITE_KEY,
  personalization: raw.VITE_PERSONALIZATION === 'true',
  googleMapsKey: raw.VITE_GOOGLE_MAPS_KEY,
  mapStyle: { light: raw.VITE_MAP_STYLE_LIGHT, dark: raw.VITE_MAP_STYLE_DARK },
} as const
