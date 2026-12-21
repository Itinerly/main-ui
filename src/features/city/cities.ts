/**
 * The cities the app offers. The backend has no list of its own: it routes in one city's
 * OpenTripPlanner graph (today Poznań), and answers any other `city` with a 404. So the list
 * lives here, and `available` says which of them the backend can plan in. Raise it when
 * the backend gets another graph.
 */

export interface StartPoint {
  name: string
  lat: number
  lon: number
}

export interface City {
  /** What the solver's `city` field takes. */
  slug: string
  name: string
  country: string
  timezone: string
  centre: { lat: number; lon: number }
  /** How far from the centre the city's places lie, for `GET /pois/nearby`. */
  radiusMeters: number
  available: boolean
  /** Where a day can start. The backend takes coordinates, and has no geocoder. */
  startPoints: StartPoint[]
}

export const CITIES: City[] = [
  {
    slug: 'poznan',
    name: 'Poznań',
    country: 'Poland',
    timezone: 'Europe/Warsaw',
    centre: { lat: 52.4082, lon: 16.9335 },
    radiusMeters: 8000,
    available: true,
    startPoints: [
      { name: 'Poznań Główny station', lat: 52.4025, lon: 16.9122 },
      { name: 'Old Market Square', lat: 52.4084, lon: 16.9342 },
      { name: 'Cathedral Island', lat: 52.4119, lon: 16.9487 },
      { name: 'Lake Malta', lat: 52.4023, lon: 17.0521 },
    ],
  },
  {
    slug: 'wroclaw',
    name: 'Wrocław',
    country: 'Poland',
    timezone: 'Europe/Warsaw',
    centre: { lat: 51.1079, lon: 17.0385 },
    radiusMeters: 8000,
    available: false,
    startPoints: [],
  },
  {
    slug: 'krakow',
    name: 'Kraków',
    country: 'Poland',
    timezone: 'Europe/Warsaw',
    centre: { lat: 50.0614, lon: 19.9366 },
    radiusMeters: 8000,
    available: false,
    startPoints: [],
  },
  {
    slug: 'gdansk',
    name: 'Gdańsk',
    country: 'Poland',
    timezone: 'Europe/Warsaw',
    centre: { lat: 54.352, lon: 18.6466 },
    radiusMeters: 8000,
    available: false,
    startPoints: [],
  },
]

export function cityBySlug(slug: string): City | undefined {
  return CITIES.find((city) => city.slug === slug)
}

/** Letters only, lower case, accents folded: "Wroclaw" finds "Wrocław". */
export function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/ł/g, 'l')
    .replace(/Ł/g, 'L')
    .toLowerCase()
}

/** The cities whose name contains what was typed. */
export function searchCities(query: string): City[] {
  const needle = fold(query.trim())
  return CITIES.filter((city) => fold(city.name).includes(needle))
}
