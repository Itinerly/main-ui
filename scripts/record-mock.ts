/**
 * Record real backend answers into mock/, for `bun run dev:mock`.
 *
 * Needs main-platform running with OTP (see its README). BACKEND_URL picks the backend,
 * default http://localhost:8000. Plans are recorded for tomorrow, 10:00 to 18:00 from the city
 * centre, so the timetables are always in range.
 *
 * The backend has no GET /cities yet. Until it does, mock/cities.json is kept by hand: the
 * bounds come from main-platform's data/otp/<city>/boundary.geojson.
 */
import type { City, ItineraryRequest } from '@/api'
import { todayIn, zonedIso } from '@/shared/lib/time'
import { metersBetween } from '../mock/api'

const backend = process.env.BACKEND_URL ?? 'http://localhost:8000'
const dir = new URL('../mock/', import.meta.url)

async function call(path: string, body?: unknown): Promise<unknown> {
  const response = await fetch(`${backend}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!response.ok) throw new Error(`${path}: ${response.status} ${await response.text()}`)
  return response.json()
}

async function save(name: string, data: unknown, pretty = true) {
  await Bun.write(new URL(name, dir), `${JSON.stringify(data, null, pretty ? 2 : undefined)}\n`)
  console.log(`Saved mock/${name}`)
}

let cities: City[]
try {
  cities = (await call('/cities')) as City[]
  await save('cities.json', cities)
} catch {
  console.log('No GET /cities on the backend yet; keeping mock/cities.json')
  cities = await Bun.file(new URL('cities.json', dir)).json()
}

const city = cities[0]
if (!city) throw new Error('mock/cities.json has no city')
const { center, bounds } = city

// A circle that covers the whole city, as the app asks for it.
const radius = Math.ceil(
  Math.max(
    ...[
      [bounds.min_lat, bounds.min_lon],
      [bounds.min_lat, bounds.max_lon],
      [bounds.max_lat, bounds.min_lon],
      [bounds.max_lat, bounds.max_lon],
    ].map(([lat, lon]) => metersBetween(center.lat, center.lon, lat ?? 0, lon ?? 0)),
  ),
)
const query = new URLSearchParams({
  lat: String(center.lat),
  lon: String(center.lon),
  radius_m: String(radius),
})
// Over a megabyte of places: kept on one line.
await save('pois.json', await call(`/pois/nearby?${query}`), false)

const today = todayIn(city.timezone)
const tomorrow = new Date(Date.parse(`${today}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10)
const request: ItineraryRequest = {
  city: city.slug,
  multi_day: false,
  start: { latitude: center.lat, longitude: center.lon },
  start_time: zonedIso(tomorrow, '10:00', city.timezone),
  end_time: zonedIso(tomorrow, '18:00', city.timezone),
  interests: [],
  transit: true,
  count: 3,
  method: 'heuristic',
  max_pois: 25,
  travel_time_limit: null,
  min_rating: 0,
  engine: 'otp',
}
console.log('Planning; the solver takes a while…')
await save('plan-transit.json', await call('/solver/itinerary', request))
await save('plan-walk.json', await call('/solver/itinerary', { ...request, transit: false }))
