import { describe, expect, test } from 'bun:test'
import { CITIES } from '@/features/city'
import { TIMETABLES } from './sources'

describe('timetable credits', () => {
  test('every city on offer has its provider credited', () => {
    for (const city of CITIES.filter((c) => c.available)) {
      expect(TIMETABLES.some((p) => p.cities.includes(city.slug))).toBe(true)
    }
  })

  test('every provider serves a city the app knows', () => {
    const slugs = CITIES.map((c) => c.slug)
    for (const provider of TIMETABLES) {
      for (const slug of provider.cities) expect(slugs).toContain(slug)
    }
  })
})
