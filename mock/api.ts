/**
 * A stand-in for the backend, for `bun run dev:mock`: it answers /api from real responses
 * recorded by `bun run record:mock` (see scripts/record-mock.ts).
 *
 * It replays, it does not plan. A plan request gets the recorded plan for its transit setting,
 * moved to the requested day and start time; the start point, interests and other settings
 * do not change it.
 */
import { readFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'
import type { City, ItineraryRequest, Poi, SolutionResponse } from '../src/api/types'

export interface MockData {
  cities: City[]
  pois: Poi[]
  plans: { transit: SolutionResponse[]; walk: SolutionResponse[] }
}

export interface MockResponse {
  status: number
  body: unknown
}

/** Long enough to see the loading state; the real solver takes 15 s or more. */
const SOLVE_DELAY_MS = 1500

export function loadMockData(dir = new URL('./', import.meta.url)): MockData {
  const read = <T>(name: string): T => JSON.parse(readFileSync(new URL(name, dir), 'utf8'))
  return {
    cities: read('cities.json'),
    pois: read('pois.json'),
    plans: { transit: read('plan-transit.json'), walk: read('plan-walk.json') },
  }
}

/** Great-circle distance in metres. */
export function metersBetween(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = Math.PI / 180
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2
  return 2 * 6_371_008.8 * Math.asin(Math.sqrt(a))
}

/** FastAPI's shape for a missing or invalid query parameter. */
function invalidQuery(name: string): MockResponse {
  return {
    status: 422,
    body: { detail: [{ loc: ['query', name], msg: 'Input should be a valid number' }] },
  }
}

function nearbyPois(query: URLSearchParams, pois: Poi[]): MockResponse {
  const values: Record<string, number> = {}
  for (const name of ['lat', 'lon', 'radius_m']) {
    const value = Number(query.get(name) ?? Number.NaN)
    if (!Number.isFinite(value)) return invalidQuery(name)
    values[name] = value
  }
  const { lat = 0, lon = 0, radius_m: radius = 0 } = values
  return {
    status: 200,
    body: pois.filter(
      (poi) => metersBetween(lat, lon, poi.location.lat, poi.location.lon) <= radius,
    ),
  }
}

/** `+01:00` from `2026-12-08T10:00:00+01:00`; `Z` when there is no offset. */
function offsetOf(iso: string): string {
  return iso.match(/[+-]\d{2}:\d{2}$/)?.[0] ?? 'Z'
}

/** `instant` as an ISO string in the given UTC offset, like the backend writes it. */
function isoAt(instant: number, offset: string): string {
  const sign = offset.startsWith('-') ? -1 : 1
  const [hh, mm] = offset === 'Z' ? [0, 0] : offset.slice(1).split(':').map(Number)
  const shift = sign * ((hh ?? 0) * 60 + (mm ?? 0)) * 60_000
  return `${new Date(instant + shift).toISOString().slice(0, 19)}${offset}`
}

/** The recorded plan, moved so its day starts at the requested start time. */
function replan(request: ItineraryRequest, recorded: SolutionResponse[]): SolutionResponse[] {
  const recordedStart = recorded[0]?.schedule[0]?.departure_time
  const start = request.start_time ?? recordedStart
  if (!recordedStart || !start) return recorded.slice(0, request.count)
  const delta = Date.parse(start) - Date.parse(recordedStart)
  const offset = offsetOf(start)
  const move = (iso: string) => isoAt(Date.parse(iso) + delta, offset)
  return recorded.slice(0, request.count).map((plan) => ({
    ...plan,
    schedule: plan.schedule.map((stop) => ({
      ...stop,
      arrival_time: move(stop.arrival_time),
      departure_time: move(stop.departure_time),
    })),
  }))
}

function solve(body: unknown, data: MockData): MockResponse {
  const request = body as ItineraryRequest | null
  if (!request || typeof request.city !== 'string') {
    return { status: 422, body: { detail: [{ loc: ['body', 'city'], msg: 'Field required' }] } }
  }
  if (!data.cities.some((city) => city.slug === request.city)) {
    return {
      status: 404,
      body: { title: 'City not served', detail: `No recorded data for ${request.city}` },
    }
  }
  const recorded = request.transit === false ? data.plans.walk : data.plans.transit
  return { status: 200, body: replan(request, recorded) }
}

/** Answer one API request. `path` has no /api prefix, as the backend sees it. */
export function handle(
  method: string,
  path: string,
  query: URLSearchParams,
  body: unknown,
  data: MockData,
): MockResponse {
  if (method === 'GET' && path === '/cities') return { status: 200, body: data.cities }
  if (method === 'GET' && path === '/pois/nearby') return nearbyPois(query, data.pois)
  if (method === 'POST' && path === '/solver/itinerary') return solve(body, data)
  return { status: 404, body: { detail: 'Not Found' } }
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  for await (const chunk of req) chunks.push(chunk as Buffer)
  const text = Buffer.concat(chunks).toString('utf8')
  try {
    return text ? JSON.parse(text) : null
  } catch {
    return null
  }
}

function send(res: ServerResponse, { status, body }: MockResponse) {
  res.statusCode = status
  res.setHeader('content-type', status < 400 ? 'application/json' : 'application/problem+json')
  res.end(JSON.stringify(body))
}

/** Vite plugin: serve /api from the recorded data instead of proxying to the backend. */
export function mockApi(): Plugin {
  let data: MockData | undefined
  return {
    name: 'itinerly-mock-api',
    apply: 'serve',
    configureServer(server) {
      server.config.logger.info('  API: mocked from mock/*.json (bun run record:mock refreshes it)')
      server.middlewares.use('/api', (req, res) => {
        data ??= loadMockData()
        const loaded = data
        const url = new URL(req.url ?? '/', 'http://mock')
        const method = req.method ?? 'GET'
        void readJson(req).then(async (body) => {
          if (method === 'POST') await new Promise((done) => setTimeout(done, SOLVE_DELAY_MS))
          send(res, handle(method, url.pathname, url.searchParams, body, loaded))
        })
      })
    },
  }
}
