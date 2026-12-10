import { describe, expect, test } from 'bun:test'
import { type PlanSearch, planSettings } from './search'

const settings: PlanSearch = {
  lat: 52.4,
  lon: 16.9,
  date: '2026-12-08',
  from: '10:00',
  to: '18:00',
  interests: { museum: 'love' },
  transit: true,
  count: 3,
  method: 'heuristic',
  maxPois: 25,
}

describe('planSettings', () => {
  test('drops what the pages add to the address, so the plan key stays the same', () => {
    const address = { ...settings, sort: 'travel', day: 1, poi: 'osm:way:1' } as PlanSearch
    expect(planSettings(address)).toEqual(settings)
  })

  test('keeps an optional setting when it is set', () => {
    const withLimit = { ...settings, travelLimitMinutes: 90 }
    expect(planSettings(withLimit)).toEqual(withLimit)
  })
})
