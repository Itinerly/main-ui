import { describe, expect, test } from 'bun:test'
import { NO_PREFERENCES, type PlanSearch, planSettings } from './search'

const settings: PlanSearch = {
  area: 'poznan',
  date: '2026-12-08',
  days: [{ lat: 52.4, lon: 16.9, from: '10:00', to: '18:00' }],
  ...NO_PREFERENCES,
  interests: { museum: 'love' },
  count: 3,
  method: 'heuristic',
  maxPois: 25,
}

describe('planSettings', () => {
  test('drops what the pages add to the address, so the plan key stays the same', () => {
    const address = { ...settings, day: 1, poi: 'osm:way:1' } as PlanSearch
    expect(planSettings(address)).toEqual(settings)
  })
})
