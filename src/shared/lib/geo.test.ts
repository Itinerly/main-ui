import { describe, expect, test } from 'bun:test'
import { distanceMeters } from './geo'

describe('distanceMeters', () => {
  test('is zero for the same point and about 111 km per degree of latitude', () => {
    expect(distanceMeters({ lat: 52.4, lon: 16.9 }, { lat: 52.4, lon: 16.9 })).toBe(0)
    const d = distanceMeters({ lat: 52, lon: 17 }, { lat: 53, lon: 17 })
    expect(d).toBeGreaterThan(111_000)
    expect(d).toBeLessThan(111_400)
  })
})
