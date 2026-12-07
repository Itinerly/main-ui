import { describe, expect, test } from 'bun:test'
import { defaultStringifySearch, parseSearchWith } from '@tanstack/react-router'
import type { City } from '@/api'
import { toRequest } from './request'
import { defaultSearch, type PlanSearch, planSearchSchema } from './search'

const city: City = {
  slug: 'poznan',
  name: 'Poznań',
  timezone: 'Europe/Warsaw',
  center: { lat: 52.4, lon: 16.92 },
  bounds: { min_lon: 16.73, min_lat: 52.29, max_lon: 17.07, max_lat: 52.51 },
}

const search: PlanSearch = {
  ...defaultSearch(city, new Date('2026-12-01T12:00:00Z')),
  date: '2026-12-05',
  interests: ['museum', 'park_garden'],
  travelLimitMinutes: 90,
}

describe('toRequest', () => {
  const request = toRequest(search, city)

  test('sends times with the city offset', () => {
    expect(request.start_time).toBe('2026-12-05T10:00:00+01:00')
    expect(request.end_time).toBe('2026-12-05T18:00:00+01:00')
  })

  test('maps settings to backend names', () => {
    expect(request.start).toEqual({ latitude: search.lat, longitude: search.lon })
    expect(request.max_pois).toBe(25)
    expect(request.travel_time_limit).toBe(90)
    expect(request.interests).toEqual(['museum', 'park_garden'])
    expect(request.multi_day).toBe(false)
    expect(request.city).toBe('poznan')
  })
})

describe('plan settings in the URL', () => {
  test('survive a round trip through the address bar', () => {
    const url = defaultStringifySearch(search)
    const parsed = parseSearchWith(JSON.parse)(url)
    expect(planSearchSchema.parse(parsed)).toEqual(search)
  })

  test('reject a day that ends before it starts', () => {
    expect(planSearchSchema.safeParse({ ...search, from: '18:00', to: '10:00' }).success).toBe(
      false,
    )
  })
})
