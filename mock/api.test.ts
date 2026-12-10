import { describe, expect, test } from 'bun:test'
import type { Area, ItineraryRequest, ItineraryResponse } from '../src/api/types'
import { handle, loadMock, type MockResponse } from './api'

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

const solve = (body: unknown) =>
  handle(mock, 'POST', '/solver/itinerary', new URLSearchParams(), body)

const alternativesOf = (response: MockResponse) => (response.body as ItineraryResponse).alternatives

describe('recordings', () => {
  const recordings = [
    ['areas.json', 'GET', '/areas', data.areas],
    ['pois.json', 'GET', '/pois', data.pois],
    ['plan-transit.json', 'POST', '/solver/itinerary', data.plans.transit],
    ['plan-walk.json', 'POST', '/solver/itinerary', data.plans.walk],
  ] as const

  test.each(recordings)('mock/%s matches the backend contract', (_, method, path, body) => {
    const response = { status: 200, contentType: 'application/json', body }
    expect(contract.checkResponse(method, path, response)).toEqual([])
  })

  test('plans carry why each place fits', () => {
    const places = data.plans.transit.alternatives.flatMap((a) => a.schedule.slice(1, -1))
    expect(places.some((stop) => stop.reasons.length > 0)).toBe(true)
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

  test('answers unknown paths, and the unrecorded multi-day solver, with 404', () => {
    expect(get('/nope').status).toBe(404)
    expect(
      handle(mock, 'POST', '/solver/itinerary/multi-day', new URLSearchParams(), {}).status,
    ).toBe(404)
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
    ['a plan in an unserved area', 'POST', '/solver/itinerary', {}, { ...plan, area: 'gdansk' }],
    ['an invalid plan', 'POST', '/solver/itinerary', {}, { ...plan, multi_day: true }],
  ]

  test.each(cases)('%s', (_, method, path, query, body) => {
    const response = handle(mock, method, path, new URLSearchParams(query), body)
    expect(contract.checkResponse(method, path, response)).toEqual([])
  })
})
