import { describe, expect, test } from 'bun:test'
import { type City, cityBySlug } from '@/features/city'
import { makePoi } from '../../../test/fixtures'
import { distanceMeters, droppedPin, isInsideCity, poiCollection } from './geo'

const poznan = cityBySlug('poznan') as City

describe('isInsideCity', () => {
  test('the centre and the old market are inside', () => {
    expect(isInsideCity(poznan, poznan.centre)).toBe(true)
    expect(isInsideCity(poznan, { lat: 52.4084, lon: 16.9342 })).toBe(true)
  })

  test('Warsaw is not', () => {
    expect(isInsideCity(poznan, { lat: 52.2297, lon: 21.0122 })).toBe(false)
  })
})

describe('distanceMeters', () => {
  test('is zero for the same point and about 111 km per degree of latitude', () => {
    expect(distanceMeters(poznan.centre, poznan.centre)).toBe(0)
    const d = distanceMeters({ lat: 52, lon: 17 }, { lat: 53, lon: 17 })
    expect(d).toBeGreaterThan(111_000)
    expect(d).toBeLessThan(111_400)
  })
})

describe('poiCollection', () => {
  test('puts longitude first, as GeoJSON wants', () => {
    const poi = makePoi('1', {})
    const [feature] = poiCollection([poi]).features
    expect(feature?.geometry.coordinates).toEqual([poi.location.lon, poi.location.lat])
    expect(feature?.properties.id).toBe('1')
  })
})

test('droppedPin keeps the coordinates', () => {
  expect(droppedPin(52.4, 16.9)).toEqual({ name: 'Pin on the map', lat: 52.4, lon: 16.9 })
})
