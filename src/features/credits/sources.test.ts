import { describe, expect, test } from 'bun:test'
import { CITIES } from '@/features/city'
import { timetableProviders } from './DataSources'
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

  // ZTM Poznań and TMB ask for the date of the last update, which only the backend knows. Poznań
  // is live without it (a known gap); nothing else may join it.
  test('no other city goes live while its provider needs a date the page cannot show', () => {
    const blocked = timetableProviders().filter(({ provider }) => provider.needsUpdateDate)
    expect(blocked.map(({ provider }) => provider.name)).toEqual(['ZTM Poznań'])
  })
})
