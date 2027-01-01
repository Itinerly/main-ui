import { describe, expect, test } from 'bun:test'
import type { ItineraryRequest } from '@/api'
import { city } from '../../../test/fixtures'
import {
  canEndAfter,
  clampEnd,
  lighterRequest,
  ROUTE_COUNT,
  toRequest,
  tripDate,
  visibleDraft,
} from './request'
import { DEFAULT_DRAFT, type Draft } from './store'

const draft = (changes: Partial<Draft> = {}): Draft => ({
  ...DEFAULT_DRAFT,
  citySlug: 'poznan',
  day: 'today',
  startTime: '10:00',
  endTime: '16:00',
  travel: 'walking',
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

  test('has no end unless the day finishes elsewhere, then it has one', () => {
    expect(toRequest(draft(), city, now)).not.toHaveProperty('end')
    expect(
      toRequest(draft({ endPoint: { name: 'Pin', lat: 52.41, lon: 16.93 } }), city, now),
    ).toMatchObject({
      end: { latitude: 52.41, longitude: 16.93 },
    })
  })

  test('has no request until the day, hours, start and travel are all chosen', () => {
    const missing: Partial<Draft>[] = [
      { startPoint: null },
      { day: null },
      { day: 'date', date: '' },
      { startTime: '' },
      { endTime: '' },
      { travel: null },
    ]
    for (const changes of missing) expect(toRequest(draft(changes), city, now)).toBeNull()
    expect(toRequest(DEFAULT_DRAFT, city, now)).toBeNull()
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

describe('with personalization', () => {
  const place = (id: string) => ({ id, name: id })
  const asked = draft({ interests: ['museums'], must: [place('a')], avoid: [place('b')] })

  test('the backend is told what is liked, asked for and avoided', () => {
    const request = toRequest(asked, city, now, true)
    expect(request?.preferences).toEqual({
      categories: { museum: 'love' },
      must_visit: ['a'],
      forbidden: ['b'],
    })
    // As interests they would leave out every other place.
    expect(request?.interests).toEqual([])
    expect(request?.count).toBe(ROUTE_COUNT)
  })

  test('without it, choices left from before are not used unseen', () => {
    expect(visibleDraft(asked, false)).toEqual(draft({ interests: [], must: [], avoid: [] }))
    expect(visibleDraft(asked, true)).toEqual(asked)
  })

  test('a backend without it is sent nothing it would refuse', () => {
    expect(toRequest(asked, city, now, false)).not.toHaveProperty('preferences')
  })
})

describe('lighterRequest', () => {
  const request = toRequest(draft(), city, now, false) as ItineraryRequest

  test('is the same day with fewer places to choose from, once', () => {
    const lighter = lighterRequest(request, 0) as ItineraryRequest
    expect(lighter.max_pois).toBeLessThan(request.max_pois)
    expect({ ...lighter, max_pois: request.max_pois }).toEqual(request)
    expect(lighterRequest(lighter, 0)).toBeNull()
  })

  test('is not made when a place asked for could be lost with the rest', () => {
    expect(lighterRequest(request, 1)).toBeNull()
  })
})

describe('the day', () => {
  test('tomorrow and a picked date', () => {
    expect(tripDate(draft({ day: 'tomorrow' }), city, now)).toBe('2026-12-09')
    expect(tripDate(draft({ day: 'date', date: '2026-12-24' }), city, now)).toBe('2026-12-24')
  })

  test('ends at the time asked for', () => {
    const request = toRequest(draft({ startTime: '09:00', endTime: '18:30' }), city, now)
    expect(request?.end_time).toBe('2026-12-08T18:30:00+01:00')
  })

  test('an end that is not an hour after the start moves to one', () => {
    expect(clampEnd('10:00', '10:20')).toBe('11:00')
    expect(clampEnd('10:00', '09:00')).toBe('11:00')
    expect(clampEnd('10:00', '14:00')).toBe('14:00')
    const request = toRequest(draft({ startTime: '15:00', endTime: '12:00' }), city, now)
    expect(request?.end_time).toBe('2026-12-08T16:00:00+01:00')
  })

  test('a start too late in the day has no end', () => {
    expect(canEndAfter('22:30')).toBe(true)
    expect(canEndAfter('23:00')).toBe(false)
  })
})
