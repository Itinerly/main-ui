import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import type { Area, Poi } from '@/api'
import { areasQuery } from '@/features/area'
import type { Plan } from '@/features/itinerary'
import type { PlanSearch } from '@/features/planner'

type Alternative = Plan['alternatives'][number]

/** The data tests start from. Each names only what it is about, and takes the rest from here. */

export const area: Area = {
  slug: 'poznan',
  name: 'Poznań',
  country: 'Poland',
  timezone: 'Europe/Warsaw',
  center: { lat: 52.4, lon: 16.92 },
  bounds: { min_lon: 16.73, min_lat: 52.29, max_lon: 17.07, max_lat: 52.51 },
  features: { searches: false },
}

/** A museum that nothing is known about but its name. */
export const makePoi = (id: string, known: Partial<Poi> = {}): Poi => ({
  id,
  categories: ['museum'],
  location: { lat: 52.4, lon: 16.9 },
  name_pl: null,
  name_en: id,
  description_en: null,
  description_pl: null,
  address: null,
  timezone: 'Europe/Warsaw',
  opening_hours: null,
  visit_duration: null,
  wikidata_id: null,
  google_maps_url: 'https://www.google.com/maps',
  statistics: null,
  attributes: { free_entry: null, wheelchair: null, good_for_children: null },
  ...known,
})

/** One day in the city, with no preferences. */
export const search: PlanSearch = {
  area: area.slug,
  date: '2026-12-11',
  days: [{ lat: area.center.lat, lon: area.center.lon, from: '10:00', to: '18:00' }],
  transit: true,
  interests: {},
  places: {},
  searches: [],
  wheelchair: false,
  preferFree: false,
  preferVariety: false,
  count: 3,
  method: 'heuristic',
  maxPois: 25,
}

export const noTotals: Alternative['totals'] = {
  places: 0,
  visitMinutes: 0,
  travelMinutes: 0,
  walkingMinutes: 0,
  waitMinutes: 0,
}

/** A route whose days have nothing in them but a score. */
export const makeRoute = (number: number, ...scores: number[]): Alternative => ({
  id: String(number),
  number,
  score: scores.reduce((sum, score) => sum + score, 0),
  totals: noTotals,
  days: scores.map((score) => ({ stops: [], hops: [], notice: null, score, totals: noTotals })),
})

/** Renders with the city and its places loaded. */
export function renderInCity(children: ReactNode, pois: Poi[] = [], city: Area = area) {
  const queryClient = new QueryClient()
  queryClient.setQueryData(areasQuery.queryKey, [city])
  queryClient.setQueryData(['pois', city.slug], pois)
  return render(<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>)
}
