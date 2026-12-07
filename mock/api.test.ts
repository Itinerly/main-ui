import { describe, expect, test } from 'bun:test'
import type { City, ItineraryRequest, Poi, SolutionResponse } from '../src/api/types'
import { handle, loadMockData, metersBetween } from './api'

const data = loadMockData()
const city = data.cities[0] as City

const get = (path: string, query: Record<string, string> = {}) =>
  handle('GET', path, new URLSearchParams(query), null, data)

const solve = (overrides: Partial<ItineraryRequest> = {}) =>
  handle(
    'POST',
    '/solver/itinerary',
    new URLSearchParams(),
    {
      city: city.slug,
      start_time: '2027-07-01T09:00:00+02:00',
      end_time: '2027-07-01T17:00:00+02:00',
      transit: true,
      count: 3,
      ...overrides,
    },
    data,
  )

describe('mock API', () => {
  test('lists the recorded city', () => {
    expect(get('/cities')).toEqual({ status: 200, body: data.cities })
  })

  test('gives only the places inside the asked circle', () => {
    const { status, body } = get('/pois/nearby', {
      lat: String(city.center.lat),
      lon: String(city.center.lon),
      radius_m: '1000',
    })
    const pois = body as Poi[]
    expect(status).toBe(200)
    expect(pois.length).toBeGreaterThan(0)
    expect(pois.length).toBeLessThan(data.pois.length)
    for (const poi of pois) {
      expect(
        metersBetween(city.center.lat, city.center.lon, poi.location.lat, poi.location.lon),
      ).toBeLessThanOrEqual(1000)
    }
  })

  test('rejects a places query without a position, as the backend does', () => {
    const { status, body } = get('/pois/nearby', { radius_m: '1000' })
    expect(status).toBe(422)
    expect(body).toEqual({ detail: [{ loc: ['query', 'lat'], msg: expect.any(String) }] })
  })

  test('moves the recorded plan to the requested day and start time', () => {
    const { status, body } = solve()
    const [plan] = body as SolutionResponse[]
    expect(status).toBe(200)
    expect(plan?.schedule[0]?.departure_time).toBe('2027-07-01T09:00:00+02:00')
    const recorded = data.plans.transit[0]?.schedule
    const moved = plan?.schedule
    // Same gaps between stops as recorded: only the day and start moved.
    const gaps = (stops = recorded) =>
      (stops ?? []).map(
        (s) => Date.parse(s.arrival_time) - Date.parse(stops?.[0]?.arrival_time ?? ''),
      )
    expect(gaps(moved)).toEqual(gaps(recorded))
  })

  test('walk-only requests get a plan without rides', () => {
    const { body } = solve({ transit: false })
    const legs = (body as SolutionResponse[]).flatMap((plan) => plan.legs.flat())
    expect(legs.length).toBeGreaterThan(0)
    expect(legs.some((leg) => leg.is_transit)).toBe(false)
  })

  test('returns no more plans than asked for', () => {
    expect(solve({ count: 1 }).body).toHaveLength(1)
  })

  test('refuses a city it has no data for', () => {
    expect(solve({ city: 'gdansk' }).status).toBe(404)
  })

  test('answers unknown paths with 404', () => {
    expect(get('/nope').status).toBe(404)
  })
})
