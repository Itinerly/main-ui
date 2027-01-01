import { describe, expect, test } from 'bun:test'
import type { ItineraryRequest, SolutionResponse } from '../src/api/types'
import { handle, loadMock } from './api.ts'

const mock = loadMock()
const get = (path: string, query: Record<string, string> = {}) =>
  handle(mock, 'GET', path, new URLSearchParams(query), null)
const post = (body: unknown) =>
  handle(mock, 'POST', '/solver/itinerary', new URLSearchParams(), body)

const request: ItineraryRequest = {
  city: 'poznan',
  start: { latitude: 52.4025, longitude: 16.9122 },
  start_time: '2026-12-22T10:00:00+01:00',
  end_time: '2026-12-22T16:00:00+01:00',
  interests: [],
  transit: false,
  count: 3,
  engine: 'otp',
  method: 'heuristic',
  max_pois: 25,
  min_rating: 0,
  multi_day: false,
  parallel: true,
}

describe('the timetable date', () => {
  test("is the served city's, in the contract's shape", () => {
    const answer = get('/cities/poznan/timetables')
    expect(answer.status).toBe(200)
    expect(mock.contract.checkResponse('GET', '/cities/{city}/timetables', answer)).toEqual([])
  })

  test('is not found for another city, like the backend today', () => {
    expect(get('/cities/krakow/timetables').status).toBe(404)
  })
})

describe('the recorded places', () => {
  test("are listed in the contract's shape", () => {
    const answer = get('/cities/poznan/pois')
    expect(answer.status).toBe(200)
    expect(mock.contract.checkResponse('GET', '/cities/{city}/pois', answer)).toEqual([])
    expect((answer.body as unknown[]).length).toBeGreaterThan(10)
  })

  test("are opened one at a time, in the contract's shape", () => {
    const answer = get(`/pois/${mock.pois[0]?.id}`)
    expect(mock.contract.checkResponse('GET', '/pois/{poi_id}', answer)).toEqual([])
  })

  test('are counted for the city', () => {
    const answer = get('/cities')
    expect(mock.contract.checkResponse('GET', '/cities', answer)).toEqual([])
  })
})

describe('the stand-in solver', () => {
  const answer = post(request)
  const solutions = answer.body as SolutionResponse[]

  test("answers in the contract's shape", () => {
    expect(answer.status).toBe(200)
    expect(mock.contract.checkResponse('POST', '/solver/itinerary', answer)).toEqual([])
    expect(solutions.length).toBeGreaterThan(0)
  })

  test("keeps to the day's window and returns to the start", () => {
    for (const { schedule } of solutions) {
      const end = Date.parse(schedule.at(-1)?.arrival_time ?? '')
      expect(end).toBeLessThanOrEqual(Date.parse(request.end_time as string))
      expect(schedule[0]?.node_id).toBe(schedule.at(-1)?.node_id)
    }
  })

  test('finishes at the end point when asked to', () => {
    const end = { latitude: 52.4106, longitude: 16.9301 }
    const oneWay = post({ ...request, end })
    expect(mock.contract.checkResponse('POST', '/solver/itinerary', oneWay)).toEqual([])
    for (const { schedule } of oneWay.body as SolutionResponse[]) {
      expect(schedule.at(-1)).toMatchObject({ lat: end.latitude, lon: end.longitude })
      expect(schedule.at(-1)?.node_id).not.toBe(schedule[0]?.node_id)
    }
  })

  test('has no place twice in a route', () => {
    for (const { route } of solutions) {
      const places = route.slice(1, -1)
      expect(new Set(places).size).toBe(places.length)
    }
  })

  test('plans in Poznań only, like the backend today', () => {
    expect(post({ ...request, city: 'krakow' }).status).toBe(404)
  })

  test('keeps to the preferences it is given', () => {
    const preferences = { categories: {}, must_visit: ['poi-14'], forbidden: ['poi-02'] }
    const { body, status } = post({ ...request, preferences })
    expect(status).toBe(200)
    for (const { route } of body as SolutionResponse[]) {
      expect(route).toContain('poi-14')
      expect(route).not.toContain('poi-02')
    }
  })

  test('refuses what the contract does, with a 422', () => {
    expect(post({ ...request, surprise: true }).status).toBe(422)
    expect(post({ ...request, interests: ['pizza'] }).status).toBe(422)
  })
})

test('the served city has an area that fits the contract', () => {
  const answer = get('/cities/poznan/area')
  expect(mock.contract.checkResponse('GET', '/cities/{city}/area', answer)).toEqual([])
})
