import { describe, expect, test } from 'bun:test'
import { city } from '../../../test/fixtures'
import { endTime, maxHours, ROUTE_COUNT, toRequest, tripDate } from './request'
import { DEFAULT_DRAFT, type Draft } from './store'

const draft = (changes: Partial<Draft> = {}): Draft => ({
  ...DEFAULT_DRAFT,
  citySlug: 'poznan',
  startPoint: city.startPoints[0] ?? null,
  ...changes,
})
// Noon on Tuesday 8 December 2026 in Warsaw.
const now = new Date('2026-12-08T11:00:00Z')

describe('toRequest', () => {
  test("is the day in the city, in the city's offset", () => {
    expect(toRequest(draft(), city, now)).toMatchObject({
      city: 'poznan',
      start: { latitude: 52.4025, longitude: 16.9122 },
      start_time: '2026-12-08T10:00:00+01:00',
      end_time: '2026-12-08T16:00:00+01:00',
      transit: false,
      count: ROUTE_COUNT,
    })
  })

  test('has no request until there is a start point', () => {
    expect(toRequest(draft({ startPoint: null }), city, now)).toBeNull()
  })

  test('transit and interests go to the backend in its words', () => {
    const request = toRequest(
      draft({ travel: 'transit', interests: ['parks', 'museums'] }),
      city,
      now,
    )
    expect(request?.transit).toBe(true)
    expect(request?.interests).toEqual(['museum', 'park_garden', 'nature'])
  })

  test('asks for more routes when places must or must not be in them, to pick from', () => {
    const request = toRequest(draft({ avoid: [{ id: 'x', name: 'X' }] }), city, now)
    expect(request?.count).toBeGreaterThan(ROUTE_COUNT)
  })
})

describe('the day', () => {
  test('tomorrow and a picked date', () => {
    expect(tripDate(draft({ day: 'tomorrow' }), city, now)).toBe('2026-12-09')
    expect(tripDate(draft({ day: 'date', date: '2026-12-24' }), city, now)).toBe('2026-12-24')
  })

  test('never runs into the next day', () => {
    expect(endTime(draft({ startTime: '20:00', hours: 8 }))).toBe('23:59')
    expect(maxHours('20:00')).toBe(3)
    expect(maxHours('23:30')).toBe(1)
  })
})
