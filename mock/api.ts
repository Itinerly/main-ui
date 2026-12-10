/**
 * A stand-in for the backend, for `bun run dev:mock`: it answers /api from real responses
 * recorded by `bun run record:mock` (see scripts/record-mock.ts).
 *
 * Requests are checked against the backend's contract first, and refused with FastAPI's 422
 * like the backend would, so a UI bug that sends a bad field fails here too.
 *
 * It replays, it does not plan. A plan request gets the recorded plan for its transit setting,
 * moved to the requested day and start time; the start point, preferences and other settings
 * do not change it. The plans were recorded loving museums and parks, so their stops carry
 * the reasons that gives, whatever the request loves.
 */
import { readFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'
import type { Area, ItineraryRequest, ItineraryResponse, Poi } from '../src/api/types'
import { type Contract, type FieldProblem, loadContract } from './contract'

export interface MockData {
  areas: Area[]
  pois: Poi[]
  plans: { transit: ItineraryResponse; walk: ItineraryResponse }
}

export interface Mock {
  data: MockData
  contract: Contract
}

export interface MockResponse {
  status: number
  contentType: 'application/json' | 'application/problem+json'
  body: unknown
}

/** Long enough to see the loading state; the real solver takes 15 s or more. */
const SOLVE_DELAY_MS = 1500

export function loadMockData(dir = new URL('./', import.meta.url)): MockData {
  const read = <T>(name: string): T => JSON.parse(readFileSync(new URL(name, dir), 'utf8'))
  return {
    areas: read('areas.json'),
    pois: read('pois.json'),
    plans: { transit: read('plan-transit.json'), walk: read('plan-walk.json') },
  }
}

export function loadMock(): Mock {
  return { data: loadMockData(), contract: loadContract() }
}

const ok = (body: unknown): MockResponse => ({ status: 200, contentType: 'application/json', body })

/** FastAPI's request validation answer (`HTTPValidationError`). */
const invalid = (detail: FieldProblem[]): MockResponse => ({
  status: 422,
  contentType: 'application/json',
  body: { detail },
})

/** The backend's problem+json for an area it does not serve. */
function areaNotServed(slug: string): MockResponse {
  return {
    status: 404,
    contentType: 'application/problem+json',
    body: {
      type: 'itinerly.not_found',
      title: 'Not Found',
      status: 404,
      detail: `Area '${slug}' is not supported.`,
    },
  }
}

const served = (slug: string, data: MockData) => data.areas.some((area) => area.slug === slug)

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
function replan(request: ItineraryRequest, recorded: ItineraryResponse): ItineraryResponse {
  const alternatives = recorded.alternatives.slice(0, request.count)
  const recordedStart = alternatives[0]?.schedule[0]?.departure_time
  if (!recordedStart) return { ...recorded, alternatives }
  const delta = Date.parse(request.start_time) - Date.parse(recordedStart)
  const offset = offsetOf(request.start_time)
  const move = (iso: string) => isoAt(Date.parse(iso) + delta, offset)
  return {
    ...recorded,
    alternatives: alternatives.map((plan) => ({
      ...plan,
      schedule: plan.schedule.map((stop) => ({
        ...stop,
        arrival_time: move(stop.arrival_time),
        departure_time: move(stop.departure_time),
      })),
    })),
  }
}

type Route = (data: MockData, query: URLSearchParams, body: unknown) => MockResponse

/** What the mock serves, by `METHOD /path`. Requests reach these only once they fit the contract. */
const ROUTES: Record<string, Route> = {
  'GET /areas': (data) => ok(data.areas),
  'GET /pois': (data, query) => {
    const slug = query.get('area') ?? ''
    return served(slug, data) ? ok(data.pois) : areaNotServed(slug)
  },
  'POST /solver/itinerary': (data, _, body) => {
    const request = body as ItineraryRequest
    if (!served(request.area, data)) return areaNotServed(request.area)
    return ok(replan(request, request.transit === false ? data.plans.walk : data.plans.transit))
  },
}

/** Answer one API request. `path` has no /api prefix, as the backend sees it. */
export function handle(
  { data, contract }: Mock,
  method: string,
  path: string,
  query: URLSearchParams,
  body: unknown,
): MockResponse {
  const route = ROUTES[`${method} ${path}`]
  // Starlette's answer for a route it does not have, e.g. the unrecorded multi-day solver.
  if (!route) return { status: 404, contentType: 'application/json', body: { detail: 'Not Found' } }
  const problems = contract.checkRequest(method, path, query, body)
  return problems.length > 0 ? invalid(problems) : route(data, query, body)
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

function send(res: ServerResponse, { status, contentType, body }: MockResponse) {
  res.statusCode = status
  res.setHeader('content-type', contentType)
  res.end(JSON.stringify(body))
}

/** Vite plugin: serve /api from the recorded data instead of proxying to the backend. */
export function mockApi(): Plugin {
  let mock: Mock | undefined
  return {
    name: 'itinerly-mock-api',
    apply: 'serve',
    configureServer(server) {
      server.config.logger.info('  API: mocked from mock/*.json (bun run record:mock refreshes it)')
      server.middlewares.use('/api', (req, res) => {
        mock ??= loadMock()
        const loaded = mock
        const url = new URL(req.url ?? '/', 'http://mock')
        const method = req.method ?? 'GET'
        void readJson(req).then(async (body) => {
          const answer = handle(loaded, method, url.pathname, url.searchParams, body)
          if (method === 'POST' && answer.status === 200) {
            await new Promise((done) => setTimeout(done, SOLVE_DELAY_MS))
          }
          send(res, answer)
        })
      })
    },
  }
}
