/**
 * A stand-in for the backend, for `bun run dev:mock`: it answers /api from a small list of
 * places in Poznań (mock/pois.json) and a stand-in solver (mock/solver.ts).
 *
 * Requests are checked against the backend's contract first, and refused with FastAPI's 422
 * like the backend would, so a UI bug that sends a bad field fails here too. Like the backend
 * today, it plans in Poznań only.
 *
 * The places' coordinates are approximate, and the few texts and opening hours are made up; the plans are not the real
 * solver's. It is for seeing the app work, not for judging what it plans.
 */
import { readFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin, PreviewServer, ViteDevServer } from 'vite'
import type { ItineraryRequest, Poi, PoiSummary } from '../src/api/types.ts'
import { type Contract, type FieldProblem, loadContract } from './contract.ts'
import { solve } from './solver.ts'

interface Mock {
  pois: Poi[]
  contract: Contract
}

export interface MockResponse {
  status: number
  contentType: 'application/json' | 'application/problem+json'
  body: unknown
}

/** Long enough to see the loading state; the real solver takes 15 s or more. */
const SOLVE_DELAY_MS = Number(process.env.MOCK_SOLVE_MS ?? 2500)
const SERVED_CITY = 'poznan'

export function loadMock(): Mock {
  const pois = JSON.parse(readFileSync(new URL('./pois.json', import.meta.url), 'utf8')) as Poi[]
  return { pois, contract: loadContract() }
}

const ok = (body: unknown): MockResponse => ({ status: 200, contentType: 'application/json', body })

const problem = (status: number, title: string, detail: string): MockResponse => ({
  status,
  contentType: 'application/problem+json',
  body: { type: 'itinerly.problem', title, status, detail },
})

/** FastAPI's request validation answer (`HTTPValidationError`). */
const invalid = (detail: FieldProblem[]): MockResponse => ({
  status: 422,
  contentType: 'application/json',
  body: { detail },
})

type Route = (mock: Mock, query: URLSearchParams, body: unknown, params: string[]) => MockResponse

/** A recorded place as the city's list has it. */
const summary = (p: Poi): PoiSummary => ({
  id: p.id,
  name_pl: p.name_pl,
  name_en: p.name_en,
  categories: p.categories,
  location: p.location,
  popularity: p.statistics?.wikidata_sitelinks ?? 0,
  visit_duration_m: p.visit_duration?.avg_m ?? null,
  recommended: p.recommended,
  opening_hours: p.opening_hours,
})

const byFame = (pois: Poi[]) => pois.map(summary).sort((a, b) => b.popularity - a.popularity)

/** Like the backend, for the one city the mock plans in; the date is made up (today). */
function timetablesRoute(city: string): MockResponse {
  if (city !== SERVED_CITY) return problem(404, 'Not Found', `City '${city}' is not supported.`)
  return ok({ city, updated: new Date().toISOString().slice(0, 10) })
}

/** A square around Poznań stands in for the served city's boundary. */
function areaRoute(city: string): MockResponse {
  if (city !== SERVED_CITY) return problem(404, 'Not Found', `City '${city}' is not supported.`)
  const ring = [
    [16.73, 52.29],
    [17.07, 52.29],
    [17.07, 52.51],
    [16.73, 52.51],
    [16.73, 52.29],
  ]
  return ok({ city, margin_m: 2000, boundary: { type: 'MultiPolygon', coordinates: [[ring]] } })
}

/** What the mock serves, by `METHOD /path`. Requests reach these only once they fit the contract. */
const ROUTES: Record<string, Route> = {
  'GET /health': () => ok({ status: 'ok' }),
  'GET /cities': ({ pois }) =>
    ok([
      { slug: SERVED_CITY, name: 'Poznań', timezone: 'Europe/Warsaw', place_count: pois.length },
    ]),
  'POST /solver/itinerary': ({ pois }, _query, body) => {
    const request = body as ItineraryRequest
    if (request.city !== SERVED_CITY) {
      return problem(404, 'Not Found', `City '${request.city}' is not supported.`)
    }
    if (request.multi_day) {
      return problem(422, 'Unprocessable Content', 'The mock plans single days only.')
    }
    if (
      request.start_time &&
      request.end_time &&
      Date.parse(request.end_time) <= Date.parse(request.start_time)
    ) {
      return problem(422, 'Unprocessable Content', 'end_time must be after start_time.')
    }
    return ok(solve(request, pois))
  },
}

/** Answer one API request. `path` has no /api prefix, as the backend sees it. */
export function handle(
  mock: Mock,
  method: string,
  path: string,
  query: URLSearchParams,
  body: unknown,
): MockResponse {
  const id = path.match(/^\/pois\/([^/]+)$/)
  if (method === 'GET' && id) {
    const poi = mock.pois.find((p) => p.id === id[1])
    return poi ? ok(poi) : problem(404, 'Not Found', `POI '${id[1]}' does not exist.`)
  }
  const timetables = path.match(/^\/cities\/([^/]+)\/timetables$/)
  if (method === 'GET' && timetables) {
    return timetablesRoute(timetables[1] as string)
  }
  const area = path.match(/^\/cities\/([^/]+)\/area$/)
  if (method === 'GET' && area) {
    return areaRoute(area[1] as string)
  }
  const places = path.match(/^\/cities\/([^/]+)\/pois$/)
  if (method === 'GET' && places) {
    return places[1] === SERVED_CITY
      ? ok(byFame(mock.pois))
      : problem(404, 'Not Found', `City '${places[1]}' is not supported.`)
  }
  const route = ROUTES[`${method} ${path}`]
  // Starlette's answer for a route it does not have.
  if (!route) return { status: 404, contentType: 'application/json', body: { detail: 'Not Found' } }
  // The contract does not have `preferences` yet; the app sends them with VITE_PERSONALIZATION only.
  const { preferences: _, ...known } = (body ?? {}) as Partial<ItineraryRequest>
  const problems = mock.contract.checkRequest(method, path, query, body && known)
  return problems.length > 0 ? invalid(problems) : route(mock, query, body, [])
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

/**
 * Answer one HTTP request from the mock. The browser may abort a request at any point (React's
 * StrictMode makes it abort the first try of every plan), and that must not stop the dev server.
 */
export async function respond(
  mock: Mock,
  req: IncomingMessage,
  res: ServerResponse,
  next: (error: unknown) => void,
): Promise<void> {
  try {
    const url = new URL(req.url ?? '/', 'http://mock')
    const method = req.method ?? 'GET'
    const answer = handle(mock, method, url.pathname, url.searchParams, await readJson(req))
    if (method === 'POST' && answer.status === 200) {
      await new Promise((done) => setTimeout(done, SOLVE_DELAY_MS))
    }
    send(res, answer)
  } catch (error) {
    // Aborted while its body was still arriving: nobody is left to answer.
    if ((error as NodeJS.ErrnoException).code === 'ECONNRESET') return
    next(error)
  }
}

/**
 * Vite plugin: serve /api from the mock instead of proxying to the backend, beside the dev
 * server or a build (`preview:mock`).
 */
export function mockApi(): Plugin {
  let mock: Mock | undefined
  const serve = ({ middlewares }: ViteDevServer | PreviewServer) => {
    middlewares.use('/api', (req, res, next) => {
      mock ??= loadMock()
      void respond(mock, req, res, next)
    })
  }
  return {
    name: 'itinerly-mock-api',
    apply: 'serve',
    configureServer(server) {
      server.config.logger.info('  API: mocked from mock/ (a stand-in solver, not the real one)')
      serve(server)
    },
    configurePreviewServer: serve,
  }
}
