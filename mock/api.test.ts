import { describe, expect, test } from 'bun:test'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import type {
  Area,
  ItineraryRequest,
  ItineraryResponse,
  MultiDayItineraryRequest,
  MultiDayItineraryResponse,
} from '../src/api/types'
import { handle, loadMock, type MockResponse, respond } from './api'

const mock = loadMock()
const { data, contract } = mock
const area = data.areas[0] as Area

const get = (path: string, query: Record<string, string> = {}) =>
  handle(mock, 'GET', path, new URLSearchParams(query), null)

const plan: ItineraryRequest = {
  area: area.slug,
  start: { latitude: area.center.lat, longitude: area.center.lon },
  start_time: '2027-07-01T09:00:00+02:00',
  end_time: '2027-07-01T17:00:00+02:00',
  preferences: {
    categories: { museum: 'love' },
    prefer_free_entry: false,
    prefer_variety: false,
    require_wheelchair: false,
  },
  transit: true,
  count: 3,
  method: 'heuristic',
  max_pois: 25,
  min_rating: 0,
  engine: 'otp',
}

const { start: _start, start_time: _from, end_time: _to, ...tripWide } = plan
const tripDay = (date: string, day_of_week: 'thursday' | 'friday', from: string) => ({
  day_of_week,
  start_latitude: area.center.lat,
  start_longitude: area.center.lon,
  start_time: `${date}T${from}:00+02:00`,
  end_time: `${date}T20:00:00+02:00`,
  max_pois: 25,
})
const trip: MultiDayItineraryRequest = {
  ...tripWide,
  days: [tripDay('2027-07-01', 'thursday', '09:00'), tripDay('2027-07-02', 'friday', '12:00')],
}

const solveTrip = (body: unknown) =>
  handle(mock, 'POST', '/solver/itinerary/multi-day', new URLSearchParams(), body)

const solve = (body: unknown) =>
  handle(mock, 'POST', '/solver/itinerary', new URLSearchParams(), body)

const alternativesOf = (response: MockResponse) => (response.body as ItineraryResponse).alternatives

describe('recordings', () => {
  const recordings = [
    ['areas.json', 'GET', '/areas', data.areas],
    ['pois.json', 'GET', '/pois', data.pois],
    ['plan-transit.json', 'POST', '/solver/itinerary', data.plans.transit],
    ['plan-walk.json', 'POST', '/solver/itinerary', data.plans.walk],
    ['trip-transit.json', 'POST', '/solver/itinerary/multi-day', data.trips.transit],
    ['trip-walk.json', 'POST', '/solver/itinerary/multi-day', data.trips.walk],
  ] as const

  test.each(recordings)('mock/%s matches the backend contract', (_, method, path, body) => {
    const response = { status: 200, contentType: 'application/json', body }
    expect(contract.checkResponse(method, path, response)).toEqual([])
  })
})

describe('mock API', () => {
  test('lists the recorded area', () => {
    expect(get('/areas')).toMatchObject({ status: 200, body: data.areas })
  })

  test('gives every recorded place for a served area', () => {
    expect(get('/pois', { area: area.slug })).toMatchObject({ status: 200, body: data.pois })
  })

  test('refuses places for an area it does not serve, as the backend does', () => {
    expect(get('/pois', { area: 'gdansk' })).toEqual({
      status: 404,
      contentType: 'application/problem+json',
      body: {
        type: 'itinerly.not_found',
        title: 'Not Found',
        status: 404,
        detail: expect.any(String),
      },
    })
  })

  test('rejects a places query without an area, as the backend does', () => {
    expect(get('/pois')).toEqual({
      status: 422,
      contentType: 'application/json',
      body: { detail: [{ type: 'missing', loc: ['query', 'area'], msg: 'Field required' }] },
    })
  })

  test('moves the recorded plan to the requested day and start time', () => {
    const response = solve(plan)
    const [first] = alternativesOf(response)
    expect(response.status).toBe(200)
    expect(first?.schedule[0]?.departure_time).toBe('2027-07-01T09:00:00+02:00')
    const recorded = data.plans.transit.alternatives[0]?.schedule
    const moved = first?.schedule
    // Same gaps between stops as recorded: only the day and start moved.
    const gaps = (stops = recorded) =>
      (stops ?? []).map(
        (s) => Date.parse(s.arrival_time) - Date.parse(stops?.[0]?.arrival_time ?? ''),
      )
    expect(gaps(moved)).toEqual(gaps(recorded))
  })

  test('must-visit places that take longer than the day leave no routes', () => {
    const must_visit = data.pois.slice(0, 40).map((poi) => poi.id)
    const response = solve({ ...plan, preferences: { ...plan.preferences, must_visit } })
    expect(response.status).toBe(200)
    expect(alternativesOf(response)).toEqual([])
  })

  test('walk-only requests get a plan without rides', () => {
    const legs = alternativesOf(solve({ ...plan, transit: false })).flatMap((a) => a.legs.flat())
    expect(legs.length).toBeGreaterThan(0)
    expect(legs.some((leg) => leg.is_transit)).toBe(false)
  })

  test('returns no more plans than asked for', () => {
    expect(alternativesOf(solve({ ...plan, count: 1 }))).toHaveLength(1)
  })

  test('refuses an area it has no data for', () => {
    expect(solve({ ...plan, area: 'gdansk' }).status).toBe(404)
  })

  test('plans every day of a trip, each at its own date and start time', () => {
    const { alternatives } = solveTrip(trip).body as MultiDayItineraryResponse
    expect(alternatives).toHaveLength(3)
    expect(alternatives[0]?.days.map((day) => day.schedule[0]?.departure_time)).toEqual([
      '2027-07-01T09:00:00+02:00',
      '2027-07-02T12:00:00+02:00',
    ])
  })

  test('trips with the same days still differ from each other', () => {
    const days = [0, 1, 2].map(() => trip.days[0])
    const { alternatives } = solveTrip({ ...trip, days }).body as MultiDayItineraryResponse
    expect(new Set(alternatives.map((a) => a.total_utility)).size).toBe(3)
  })

  test('refuses a trip longer than the backend plans', () => {
    const [day] = trip.days
    expect(solveTrip({ ...trip, days: Array(6).fill(day) }).status).toBe(422)
  })

  test('answers unknown paths with 404', () => {
    expect(get('/nope').status).toBe(404)
  })
})

describe('mock API request checks, as the backend does them', () => {
  test('rejects a field the backend does not know', () => {
    expect(solve({ ...plan, multi_day: false })).toEqual({
      status: 422,
      contentType: 'application/json',
      body: {
        detail: [
          {
            type: 'extra_forbidden',
            loc: ['body', 'multi_day'],
            msg: 'Extra inputs are not permitted',
          },
        ],
      },
    })
  })

  test('rejects a category that does not exist', () => {
    const response = solve({ ...plan, preferences: { categories: { museums: 'love' } } })
    expect(response.status).toBe(422)
    expect(response.body).toEqual({
      detail: [
        expect.objectContaining({ loc: ['body', 'preferences', 'categories', 'museums', '[key]'] }),
      ],
    })
  })

  test('rejects a plan without its day', () => {
    const { start_time: _, ...noStart } = plan
    expect(solve(noStart).body).toEqual({
      detail: [{ type: 'missing', loc: ['body', 'start_time'], msg: 'Field required' }],
    })
  })

  test('says how each search was read, and whether a place matches it', () => {
    const searches = ['museum', 'cat submarine']
    const { body } = solve({ ...plan, preferences: { ...plan.preferences, searches } })
    expect((body as ItineraryResponse).personalization.searches).toMatchObject([
      { text: 'museum', matched: true },
      { text: 'cat submarine', matched: false },
    ])
  })

  test('rejects a plan request without a body', () => {
    expect(solve(null).body).toEqual({
      detail: [{ type: 'missing', loc: ['body'], msg: 'Field required' }],
    })
  })
})

describe('mock answers match the backend contract', () => {
  const cases: [string, string, string, Record<string, string>, unknown][] = [
    ['areas', 'GET', '/areas', {}, null],
    ['places', 'GET', '/pois', { area: area.slug }, null],
    ['places of an unserved area', 'GET', '/pois', { area: 'gdansk' }, null],
    ['places without an area', 'GET', '/pois', {}, null],
    ['a plan', 'POST', '/solver/itinerary', {}, plan],
    ['a walking plan', 'POST', '/solver/itinerary', {}, { ...plan, transit: false }],
    [
      'a plan with searches',
      'POST',
      '/solver/itinerary',
      {},
      { ...plan, preferences: { searches: ['street art'] } },
    ],
    ['a trip', 'POST', '/solver/itinerary/multi-day', {}, trip],
    ['a plan in an unserved area', 'POST', '/solver/itinerary', {}, { ...plan, area: 'gdansk' }],
    ['an invalid plan', 'POST', '/solver/itinerary', {}, { ...plan, multi_day: true }],
  ]

  test.each(cases)('%s', (_, method, path, query, body) => {
    const response = handle(mock, method, path, new URLSearchParams(query), body)
    expect(contract.checkResponse(method, path, response)).toEqual([])
  })
})

describe('a request that breaks while its body arrives', () => {
  /** What `respond` passes on when reading the body fails with `error`. */
  async function passedOn(error: Error): Promise<unknown[]> {
    const body = Readable.from(
      (async function* () {
        yield Buffer.from('{"area":')
        throw error
      })(),
    )
    const req = Object.assign(body, { method: 'POST', url: '/solver/itinerary' })
    const errors: unknown[] = []
    await respond(mock, req as unknown as IncomingMessage, {} as ServerResponse, (e) =>
      errors.push(e),
    )
    return errors
  }

  test('is dropped when the browser aborted it', async () => {
    const aborted = Object.assign(new Error('aborted'), { code: 'ECONNRESET' })
    expect(await passedOn(aborted)).toEqual([])
  })

  test('is passed to Vite when anything else went wrong', async () => {
    const error = new Error('broken')
    expect(await passedOn(error)).toEqual([error])
  })
})
