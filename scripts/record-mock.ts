/**
 * Record real backend answers into mock/, for `bun run dev:mock`.
 *
 * Needs main-platform running with OTP (see its README). BACKEND_URL picks the backend,
 * default http://localhost:8000. Plans are recorded for tomorrow, 10:00 to 18:00 from the area
 * centre, so the timetables are always in range, loving museums and parks so the stops carry
 * reasons.
 */
import type { Area, ItineraryRequest } from '@/api'
import { todayIn, zonedIso } from '@/shared/lib/time'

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

const areas = (await call('/areas')) as Area[]
await save('areas.json', areas)

const area = areas[0]
if (!area) throw new Error('The backend serves no area')
const { center } = area

// Over a megabyte of places: kept on one line.
await save('pois.json', await call(`/pois?${new URLSearchParams({ area: area.slug })}`), false)

const today = todayIn(area.timezone)
const tomorrow = new Date(Date.parse(`${today}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10)
const request: ItineraryRequest = {
  area: area.slug,
  start: { latitude: center.lat, longitude: center.lon },
  start_time: zonedIso(tomorrow, '10:00', area.timezone),
  end_time: zonedIso(tomorrow, '18:00', area.timezone),
  preferences: {
    categories: { museum: 'love', park_garden: 'love' },
    prefer_free_entry: false,
    prefer_variety: false,
    require_wheelchair: false,
  },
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
