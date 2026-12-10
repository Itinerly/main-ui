import { describe, expect, test } from 'bun:test'
import { defaultStringifySearch, parseSearchWith } from '@tanstack/react-router'
import type { Area, CategoryRatings } from '@/api'
// The mock's contract check: what the backend would refuse with a 422.
import { loadContract } from '../../../mock/contract'
import { toRequest } from './request'
import { defaultSearch, type PlanSearch, planSearchSchema } from './search'

const area: Area = {
  slug: 'poznan',
  name: 'Poznań',
  timezone: 'Europe/Warsaw',
  center: { lat: 52.4, lon: 16.92 },
  bounds: { min_lon: 16.73, min_lat: 52.29, max_lon: 17.07, max_lat: 52.51 },
  features: { searches: false },
}

const search: PlanSearch = {
  ...defaultSearch(area, new Date('2026-12-01T12:00:00Z')),
  date: '2026-12-05',
  interests: { museum: 'love', park_garden: 'love', sports_venue: 'hate' },
  travelLimitMinutes: 90,
}

describe('toRequest', () => {
  const request = toRequest(search, area)

  test('sends times with the area offset', () => {
    expect(request.start_time).toBe('2026-12-05T10:00:00+01:00')
    expect(request.end_time).toBe('2026-12-05T18:00:00+01:00')
  })

  test('maps settings to backend names', () => {
    expect(request.start).toEqual({ latitude: search.lat, longitude: search.lon })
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
    expect(request.preferences?.excluded_categories).toBeUndefined()
  })

  test('sends no ratings when every kind is neutral', () => {
    expect(toRequest({ ...search, interests: {} }, area).preferences?.categories).toEqual({})
  })

  test('fits the backend contract', () => {
    const contract = loadContract()
    expect(
      contract.checkRequest('POST', '/solver/itinerary', new URLSearchParams(), request),
    ).toEqual([])
  })

  test('a misspelt category does not compile', () => {
    // @ts-expect-error: the category is `museum`
    const ratings: CategoryRatings = { museums: 'love' }
    expect(ratings).toBeDefined()
  })
})

describe('plan settings in the URL', () => {
  test('survive a round trip through the address bar', () => {
    const url = defaultStringifySearch(search)
    const parsed = parseSearchWith(JSON.parse)(url)
    expect(planSearchSchema.parse(parsed)).toEqual(search)
  })

  test('older links that list interests still open, with those kinds loved', () => {
    const parsed = planSearchSchema.parse({ ...search, interests: ['museum', 'beach'] })
    expect(parsed.interests).toEqual({ museum: 'love', beach: 'love' })
  })

  test('unknown kinds of place or feelings in a link are dropped, not fatal', () => {
    const parsed = planSearchSchema.parse({
      ...search,
      interests: { museum: 'hate', museums: 'love', beach: 'adore' },
    })
    expect(parsed.interests).toEqual({ museum: 'hate' })
  })

  test('reject a day that ends before it starts', () => {
    expect(planSearchSchema.safeParse({ ...search, from: '18:00', to: '10:00' }).success).toBe(
      false,
    )
  })
})
