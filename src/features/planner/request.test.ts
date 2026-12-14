import { describe, expect, test } from 'bun:test'
import { defaultStringifySearch, parseSearchWith } from '@tanstack/react-router'
// The mock's contract check: what the backend would refuse with a 422.
import { loadContract } from '../../../mock/contract'
import { area, search as noPreferences } from '../../../test/fixtures'
import { isTripRequest, toMultiDayRequest, toRequest } from './request'
import { type DaySettings, type PlanSearch, planSettings, resultsSearchSchema } from './search'

const day: DaySettings = {
  lat: 52.4,
  lon: 16.92,
  from: '10:00',
  to: '18:00',
  travelLimitMinutes: 90,
}

const search: PlanSearch = {
  ...noPreferences,
  date: '2026-12-05',
  days: [day],
  interests: { museum: 'love', park_garden: 'love', sports_venue: 'hate' },
}

describe('toRequest', () => {
  const request = toRequest(search, area)

  test('sends times with the area offset', () => {
    expect(request.start_time).toBe('2026-12-05T10:00:00+01:00')
    expect(request.end_time).toBe('2026-12-05T18:00:00+01:00')
  })

  test('maps settings to backend names', () => {
    expect(request.start).toEqual({ latitude: 52.4, longitude: 16.92 })
    expect(request.max_pois).toBe(25)
    expect(request.travel_time_limit).toBe(90)
    expect(request.area).toBe('poznan')
  })

  test('sends loved and avoided kinds of place as ratings, not as a filter', () => {
    expect(request.preferences?.categories).toEqual({
      museum: 'love',
      park_garden: 'love',
      sports_venue: 'hate',
    })
    expect(request).not.toHaveProperty('interests')
    expect(request.preferences?.excluded_categories).toEqual([])
  })

  const strict: PlanSearch = {
    ...search,
    interests: { museum: 'love', beach: 'never' },
    places: { 'osm:way:1': 'must', 'osm:way:2': 'never' },
    searches: ['street art'],
    wheelchair: true,
    preferFree: true,
    preferVariety: true,
  }

  test('sends the rules, the picked places and the kinds never to visit', () => {
    expect(toRequest(strict, area).preferences).toEqual({
      categories: { museum: 'love' },
      excluded_categories: ['beach'],
      must_visit: ['osm:way:1'],
      forbidden: ['osm:way:2'],
      searches: [],
      prefer_free_entry: true,
      prefer_variety: true,
      require_wheelchair: true,
    })
  })

  test("sends the traveller's own searches only where the area takes them", () => {
    const withSearches = { ...area, features: { searches: true } }
    expect(toRequest(strict, withSearches).preferences?.searches).toEqual(['street art'])
    expect(toMultiDayRequest(strict, withSearches).preferences?.searches).toEqual(['street art'])
  })

  test('fits the backend contract', () => {
    const contract = loadContract()
    expect(
      contract.checkRequest('POST', '/solver/itinerary', new URLSearchParams(), request),
    ).toEqual([])
  })
})

describe('toMultiDayRequest', () => {
  const trip: PlanSearch = {
    ...search,
    date: '2026-10-24',
    days: [day, { ...day, lat: 52.41, from: '12:00', travelLimitMinutes: undefined }],
  }
  const request = toMultiDayRequest(trip, area)

  test('sends each day with its own date, weekday, hours and start', () => {
    expect(request.days).toEqual([
      expect.objectContaining({
        day_of_week: 'saturday',
        start_latitude: 52.4,
        start_time: '2026-10-24T10:00:00+02:00',
        end_time: '2026-10-24T18:00:00+02:00',
      }),
      // The clocks go back that night, so the second day has another offset.
      expect.objectContaining({
        day_of_week: 'sunday',
        start_latitude: 52.41,
        start_time: '2026-10-25T12:00:00+01:00',
        end_time: '2026-10-25T18:00:00+01:00',
      }),
    ])
  })

  test('sends an end only for the days that end somewhere else', () => {
    const [first, second] = trip.days as [DaySettings, DaySettings]
    const days = [first, { ...second, end: { lat: 52.42, lon: 16.95 } }]
    const sent = toMultiDayRequest({ ...trip, days }, area).days
    expect(sent.map((d) => [d.end_latitude, d.end_longitude])).toEqual([
      [null, null],
      [52.42, 16.95],
    ])
  })

  test('a single day that ends somewhere else is sent as a trip of one day', () => {
    const oneWay = { ...search, days: [{ ...day, end: { lat: 52.42, lon: 16.95 } }] }
    expect(isTripRequest(search)).toBe(false)
    expect(isTripRequest(trip)).toBe(true)
    expect(isTripRequest(oneWay)).toBe(true)
    const path = '/solver/itinerary/multi-day'
    const sent = toMultiDayRequest(oneWay, area)
    expect(loadContract().checkRequest('POST', path, new URLSearchParams(), sent)).toEqual([])
  })

  test("a day without a travel limit does not get another day's", () => {
    expect(request.days.map((d) => d.travel_time_limit)).toEqual([90, null])
    expect(request.travel_time_limit).toBeNull()
  })

  test('fits the backend contract', () => {
    const path = '/solver/itinerary/multi-day'
    expect(loadContract().checkRequest('POST', path, new URLSearchParams(), request)).toEqual([])
  })
})

describe('plan settings in the URL', () => {
  const opened = (link: object) =>
    resultsSearchSchema.safeParse(parseSearchWith(JSON.parse)(defaultStringifySearch(link)))

  const full: PlanSearch = {
    ...search,
    days: [day, { ...day, from: '12:00', end: { lat: 52.41, lon: 16.95 } }],
    interests: { beach: 'never' },
    places: { 'osm:way:1': 'must' },
    searches: ['street art'],
    wheelchair: true,
  }

  test('survive a round trip through the address bar', () => {
    expect(opened(full).data).toEqual(full)
  })

  test('are the same plan whichever day or place of it is open', () => {
    const { data } = opened({ ...full, day: 1, poi: 'osm:way:1' })
    expect(data && planSettings(data)).toEqual(full)
  })

  const { interests: _, ...incomplete } = full
  test.each([
    ['without one of the settings', incomplete],
    ['with a kind of place that does not exist', { ...full, interests: { museums: 'love' } }],
    ['for more days than the backend plans', { ...full, days: Array(6).fill(day) }],
    ['for a day that ends before it starts', { ...full, days: [{ ...day, to: '09:00' }] }],
    ['with a search the backend would refuse', { ...full, searches: ['x'] }],
  ])('a link %s does not open', (_, link) => {
    expect(opened(link).success).toBe(false)
  })
})
