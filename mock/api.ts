/**
 * A stand-in for the backend, for `bun run dev:mock`: it answers /api from real responses
 * recorded by `bun run record:mock` (see scripts/record-mock.ts).
 *
 * Requests are checked against the backend's contract first, and refused with FastAPI's 422
 * like the backend would, so a UI bug that sends a bad field fails here too.
 *
 * It replays, it does not plan. A plan request gets the recorded plan for its transit setting,
 * moved to the requested day and start time; the start and end points, preferences and other
 * settings do not change it, except that must-visit places past what the trip has time for are
 * reported as skipped. Searches get an answer too, from a plain text match on the places.
 * A trip gets the first days of a recorded trip of the longest length the backend plans.
 */
import { readFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { fileURLToPath } from 'node:url'
import type { Plugin, PreviewServer, ViteDevServer } from 'vite'
import type {
  Area,
  DaySolutionResponse,
  ItineraryRequest,
  ItineraryResponse,
  MultiDayItineraryRequest,
  MultiDayItineraryResponse,
  Poi,
} from '../src/api/types'
import { type Contract, type FieldProblem, loadContract } from './contract.ts'

interface MockData {
  areas: Area[]
  pois: Poi[]
  plans: { transit: ItineraryResponse; walk: ItineraryResponse }
  trips: { transit: MultiDayItineraryResponse; walk: MultiDayItineraryResponse }
}

interface Mock {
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

function loadMockData(dir = new URL('./', import.meta.url)): MockData {
  const read = <T>(name: string): T => JSON.parse(readFileSync(new URL(name, dir), 'utf8'))
  return {
    areas: read('areas.json'),
    pois: read('pois.json'),
    plans: { transit: read('plan-transit.json'), walk: read('plan-walk.json') },
    trips: { transit: read('trip-transit.json'), walk: read('trip-walk.json') },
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

/** A recorded day, moved to start at `startTime`. */
function moveTo<Day extends DaySolutionResponse>(startTime: string, plan: Day): Day {
  const recordedStart = plan.schedule[0]?.departure_time
  if (!recordedStart) return plan
  const delta = Date.parse(startTime) - Date.parse(recordedStart)
  const offset = offsetOf(startTime)
  const move = (iso: string) => isoAt(Date.parse(iso) + delta, offset)
  return {
    ...plan,
    schedule: plan.schedule.map((stop) => ({
      ...stop,
      arrival_time: move(stop.arrival_time),
      departure_time: move(stop.departure_time),
    })),
  }
}

/** As many as the backend names for a search. */
const MAX_TOP_MATCHES = 3

const words = (text: string) => text.toLowerCase().split(/\W+/).filter(Boolean)

/** What the request's searches found. The backend goes by meaning; this, by the words alone. */
function personalizationOf(
  { preferences }: Pick<ItineraryRequest, 'preferences'>,
  pois: Poi[],
): ItineraryResponse['personalization'] {
  const searches = preferences?.searches ?? []
  const places = searches.length
    ? pois.map(({ id, name_en, description_en }) => ({
        id,
        words: new Set(words(`${name_en} ${description_en}`)),
      }))
    : []
  return {
    searches: searches.map((text) => {
      const matches = places.filter((place) => words(text).every((word) => place.words.has(word)))
      return {
        text,
        status: matches.length > 0 ? ('matched' as const) : ('unmatched' as const),
        top_matches: matches.slice(0, MAX_TOP_MATCHES).map(({ id }) => id),
      }
    }),
  }
}

/** The recorded plan, moved so its day starts at the requested start time. */
function replan(request: ItineraryRequest, recorded: ItineraryResponse): ItineraryResponse {
  return {
    ...recorded,
    alternatives: recorded.alternatives
      .slice(0, request.count)
      .map((plan) => moveTo(request.start_time, plan)),
  }
}

/**
 * The recorded trip, cut to the requested number of days and each day moved to its own start.
 * The solver visits a place once per trip, so no cut of it repeats one.
 */
function replanTrip(
  request: MultiDayItineraryRequest,
  recorded: MultiDayItineraryResponse,
): MultiDayItineraryResponse {
  const trips = recorded.alternatives.slice(0, request.count).map((trip) => {
    const days = request.days.map((day, i) =>
      moveTo(day.start_time, trip.days[i] as DaySolutionResponse),
    )
    const sum = (of: (day: DaySolutionResponse) => number) =>
      days.reduce((total, day) => total + of(day), 0)
    return {
      ...trip,
      days,
      total_utility: sum((d) => d.total_utility),
      total_travel_time_minutes: sum((d) => d.total_travel_time_minutes),
      total_visit_time_minutes: sum((d) => d.total_visit_time_minutes),
      total_wait_time_minutes: sum((d) => d.total_wait_time_minutes),
      total_walking_time_minutes: sum((d) => d.total_walking_time_minutes),
      total_transfers: sum((d) => d.total_transfers),
    }
  })
  // Best first, as the backend answers: the cut can change which trip that is.
  return { ...recorded, alternatives: trips.sort((a, b) => b.total_utility - a.total_utility) }
}

/** The must-visit places left once the ones before them have used up the hours given. */
function mustVisitsWithoutTime(
  { preferences }: Pick<ItineraryRequest, 'preferences'>,
  days: { start_time: string; end_time: string }[],
  pois: Poi[],
): string[] {
  const visitMinutes = new Map(pois.map((poi) => [poi.id, poi.visit_duration?.avg_m ?? 0]))
  let minutesLeft = days.reduce(
    (total, day) => total + (Date.parse(day.end_time) - Date.parse(day.start_time)) / 60_000,
    0,
  )
  return (preferences?.must_visit ?? []).filter((id) => {
    minutesLeft -= visitMinutes.get(id) ?? 0
    return minutesLeft < 0
  })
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
    const plan = replan(request, request.transit === false ? data.plans.walk : data.plans.transit)
    const skipped = mustVisitsWithoutTime(request, [request], data.pois)
    const alternatives = plan.alternatives.map((solution) => ({
      ...solution,
      skipped_must_visit: skipped.filter((id) => !solution.route.includes(id)),
    }))
    return ok({ ...plan, alternatives, personalization: personalizationOf(request, data.pois) })
  },
  'POST /solver/itinerary/multi-day': (data, _, body) => {
    const request = body as MultiDayItineraryRequest
    if (!served(request.area, data)) return areaNotServed(request.area)
    const trip = replanTrip(
      request,
      request.transit === false ? data.trips.walk : data.trips.transit,
    )
    const skipped = mustVisitsWithoutTime(request, request.days, data.pois)
    const alternatives = trip.alternatives.map((solution) => ({
      ...solution,
      skipped_must_visit: skipped.filter(
        (id) => !solution.days.some(({ route }) => route.includes(id)),
      ),
    }))
    return ok({ ...trip, alternatives, personalization: personalizationOf(request, data.pois) })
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
  // Starlette's answer for a route it does not have.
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
 * Vite plugin: serve /api from the recorded data instead of proxying to the backend, beside the
 * dev server or a build (`preview:mock`).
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
      server.config.logger.info('  API: mocked from mock/*.json (bun run record:mock refreshes it)')
      // Re-recorded while the server runs: read the new answers, not the ones in memory.
      const dir = fileURLToPath(new URL('./', import.meta.url))
      server.watcher.on('change', (file) => {
        if (file.startsWith(dir) && file.endsWith('.json')) mock = undefined
      })
      serve(server)
    },
    configurePreviewServer: serve,
  }
}
