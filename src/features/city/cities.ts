import type { Lang } from '@/shared/i18n'

/**
 * The cities the app offers. The backend has no list of its own: it routes in one city's
 * OpenTripPlanner graph (Poznań, Wrocław, Kraków and London), and answers any other `city` with a 404. So the list
 * lives here, and `available` says which of them the backend can plan in. Raise it when
 * the backend gets another graph.
 */

export interface StartPoint {
  /** In English for the ones below, which `pointName` translates. */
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

/** What a pin dropped on the map is called. */
export const PIN_NAME = 'Pin on the map'

/** The Polish for the start points below and the pin. */
const POLISH_NAMES: Record<string, string> = {
  'Poznań Główny station': 'Dworzec Poznań Główny',
  'Old Market Square': 'Stary Rynek',
  'Cathedral Island': 'Ostrów Tumski',
  'Lake Malta': 'Jezioro Maltańskie',
  'Wrocław Główny station': 'Dworzec Wrocław Główny',
  'Wrocław Market Square': 'Rynek we Wrocławiu',
  'Kraków Główny station': 'Dworzec Kraków Główny',
  'Main Market Square': 'Rynek Główny',
  'Wawel Castle': 'Zamek Królewski na Wawelu',
  "King's Cross St Pancras station": "Dworzec King's Cross St Pancras",
  'Westminster Abbey': 'Opactwo Westminsterskie',
  'Tower of London': 'Twierdza Tower of London',
  'London Bridge station': 'Dworzec London Bridge',
  'Roma Termini station': 'Dworzec Roma Termini',
  Colosseum: 'Koloseum',
  'Piazza Navona': 'Plac Navona',
  "St Peter's Square": 'Plac Świętego Piotra',
  'Gdańsk Główny station': 'Dworzec Gdańsk Główny',
  'Long Market': 'Długi Targ',
  'Oliwa Cathedral': 'Katedra w Oliwie',
  'Barcelona Sants station': 'Dworzec Barcelona Sants',
  'Plaça de Catalunya': 'Plac Katalonii',
  'Sagrada Família': 'Sagrada Família (bazylika)',
  [PIN_NAME]: 'Pinezka na mapie',
}

/**
 * A start or end point's name in the interface's language. Drafts and saved routes keep the English
 * one, so it is translated where it shows. Any other name, such as a place's, stays as it is.
 */
export function pointName(name: string, lang: Lang): string {
  return lang === 'pl' ? (POLISH_NAMES[name] ?? name) : name
}

const POLISH_CITY_NAMES: Record<string, string> = {
  Rome: 'Rzym',
  London: 'Londyn',
}

/** A city's name in the interface's language ("Rome" is "Rzym" in Polish). */
export function cityName(city: City, lang: Lang): string {
  return lang === 'pl' ? (POLISH_CITY_NAMES[city.name] ?? city.name) : city.name
}

/** The start points whose name, in either language, contains what was typed. */
export function searchStartPoints(city: City, query: string): StartPoint[] {
  const needle = fold(query.trim())
  return city.startPoints.filter(({ name }) =>
    [name, pointName(name, 'pl')].some((n) => fold(n).includes(needle)),
  )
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
    available: true,
    startPoints: [
      { name: 'Wrocław Główny station', lat: 51.0987, lon: 17.0368 },
      { name: 'Wrocław Market Square', lat: 51.11, lon: 17.0319 },
      { name: 'Cathedral Island', lat: 51.1141, lon: 17.0463 },
    ],
  },
  {
    slug: 'krakow',
    name: 'Kraków',
    country: 'Poland',
    timezone: 'Europe/Warsaw',
    centre: { lat: 50.0614, lon: 19.9366 },
    radiusMeters: 8000,
    available: true,
    startPoints: [
      { name: 'Kraków Główny station', lat: 50.0675, lon: 19.9449 },
      { name: 'Main Market Square', lat: 50.0617, lon: 19.9373 },
      { name: 'Wawel Castle', lat: 50.054, lon: 19.9352 },
    ],
  },
  {
    slug: 'gdansk',
    name: 'Gdańsk',
    country: 'Poland',
    timezone: 'Europe/Warsaw',
    centre: { lat: 54.352, lon: 18.6466 },
    radiusMeters: 8000,
    available: true,
    startPoints: [
      { name: 'Gdańsk Główny station', lat: 54.3563, lon: 18.6431 },
      { name: 'Long Market', lat: 54.3486, lon: 18.6531 },
      { name: 'Oliwa Cathedral', lat: 54.4096, lon: 18.5593 },
    ],
  },
  {
    slug: 'greater-london',
    name: 'London',
    country: 'United Kingdom',
    timezone: 'Europe/London',
    centre: { lat: 51.5074, lon: -0.1278 },
    radiusMeters: 10000,
    available: true,
    startPoints: [
      { name: "King's Cross St Pancras station", lat: 51.5308, lon: -0.1238 },
      { name: 'Westminster Abbey', lat: 51.4994, lon: -0.1273 },
      { name: 'Tower of London', lat: 51.5081, lon: -0.0759 },
      { name: 'London Bridge station', lat: 51.5055, lon: -0.0864 },
    ],
  },
  {
    slug: 'barcelona',
    name: 'Barcelona',
    country: 'Spain',
    timezone: 'Europe/Madrid',
    centre: { lat: 41.3874, lon: 2.1686 },
    radiusMeters: 8000,
    available: true,
    startPoints: [
      { name: 'Barcelona Sants station', lat: 41.3791, lon: 2.14 },
      { name: 'Plaça de Catalunya', lat: 41.387, lon: 2.17 },
      { name: 'Sagrada Família', lat: 41.4036, lon: 2.1744 },
    ],
  },
  {
    slug: 'roma',
    name: 'Rome',
    country: 'Italy',
    timezone: 'Europe/Rome',
    centre: { lat: 41.9028, lon: 12.4964 },
    radiusMeters: 8000,
    available: true,
    startPoints: [
      { name: 'Roma Termini station', lat: 41.9009, lon: 12.5016 },
      { name: 'Colosseum', lat: 41.8902, lon: 12.4922 },
      { name: 'Piazza Navona', lat: 41.8992, lon: 12.4731 },
      { name: "St Peter's Square", lat: 41.9022, lon: 12.4539 },
    ],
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
  return CITIES.filter((city) =>
    [city.name, cityName(city, 'pl')].some((name) => fold(name).includes(needle)),
  )
}
