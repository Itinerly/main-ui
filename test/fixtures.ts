import type { Poi, PoiSummary, SolutionResponse } from '@/api'
import type { City } from '@/features/city'
import type { Route, Stop } from '@/features/itinerary'

/** The data tests start from. Each names only what it is about, and takes the rest from here. */

export const city: City = {
  slug: 'poznan',
  name: 'Poznań',
  country: 'Poland',
  timezone: 'Europe/Warsaw',
  centre: { lat: 52.4082, lon: 16.9335 },
  radiusMeters: 8000,
  available: true,
  startPoints: [{ name: 'Poznań Główny station', lat: 52.4025, lon: 16.9122 }],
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
  recommended: null,
  statistics: null,
  attributes: { free_entry: null, wheelchair: null, good_for_children: null },
  ...known,
})

/** The same, as the city's list has it. */
export const makeSummary = (id: string, known: Partial<PoiSummary> = {}): PoiSummary => ({
  id,
  categories: ['museum'],
  location: { lat: 52.4, lon: 16.9 },
  name_pl: null,
  name_en: id,
  popularity: 0,
  visit_duration_m: null,
  recommended: null,
  opening_hours: null,
  ...known,
})

export const makeStop = (id: string, number: number, known: Partial<Stop> = {}): Stop => ({
  id,
  name: id,
  number,
  position: [16.93, 52.41],
  arrival: '2026-12-22T10:00:00+01:00',
  departure: '2026-12-22T10:45:00+01:00',
  visitMinutes: 45,
  ...known,
})

/** A route through the given places, walking 10 minutes between them. */
export const makeRoute = (ids: string[], walkingMinutes = 10 * (ids.length + 1)): Route => ({
  stops: ids.map((id, i) => makeStop(id, i + 1)),
  hops: [...ids, 'end'].map(() => ({ legs: [], minutes: 10, meters: 800 })),
  start: { position: [16.91, 52.4], at: '2026-12-22T10:00:00+01:00' },
  end: { position: [16.91, 52.4], at: '2026-12-22T16:00:00+01:00' },
  totals: { minutes: 360, walkingMinutes, meters: 800 * (ids.length + 1) },
})

/** What the backend sends for one day: start, two places, and back to the start. */
export const solution: SolutionResponse = {
  route: ['start', 'a', 'b', 'start'],
  schedule: [
    {
      node_id: 'start',
      name: 'Start',
      arrival_time: '2026-12-22T10:00:00+01:00',
      departure_time: '2026-12-22T10:00:00+01:00',
      visit_duration_minutes: 0,
      wait_minutes: 0,
      lat: 52.4,
      lon: 16.9,
    },
    {
      node_id: 'a',
      name: 'Royal Castle',
      arrival_time: '2026-12-22T10:10:00+01:00',
      departure_time: '2026-12-22T11:10:00+01:00',
      visit_duration_minutes: 60,
      wait_minutes: 0,
      lat: 52.41,
      lon: 16.93,
    },
    {
      node_id: 'b',
      name: 'Fara Church',
      arrival_time: '2026-12-22T11:20:00+01:00',
      departure_time: '2026-12-22T12:00:00+01:00',
      visit_duration_minutes: 40,
      wait_minutes: 0,
      lat: 52.405,
      lon: 16.934,
    },
    {
      node_id: 'start',
      name: 'Start',
      arrival_time: '2026-12-22T12:10:00+01:00',
      departure_time: '2026-12-22T12:10:00+01:00',
      visit_duration_minutes: 0,
      wait_minutes: 0,
      lat: 52.4,
      lon: 16.9,
    },
  ],
  legs: [
    [
      leg(10, 800, [
        [52.4, 16.9],
        [52.41, 16.93],
      ]),
    ],
    [
      leg(10, 600, [
        [52.41, 16.93],
        [52.405, 16.934],
      ]),
    ],
    [
      leg(10, 900, [
        [52.405, 16.934],
        [52.4, 16.9],
      ]),
    ],
  ],
  solved: true,
  solver_name: 'test',
  total_utility: 2,
  total_travel_time_minutes: 30,
  total_visit_time_minutes: 100,
  total_walking_time_minutes: 30,
  total_wait_time_minutes: 0,
  total_transfers: 0,
}

function leg(
  minutes: number,
  meters: number,
  geometry: number[][],
): SolutionResponse['legs'][number][number] {
  return {
    source_id: 'x',
    target_id: 'y',
    transit_mode: 'WALK',
    is_transit: false,
    is_fallback: false,
    travel_time_minutes: minutes,
    distance_meters: meters,
    geometry,
  }
}
