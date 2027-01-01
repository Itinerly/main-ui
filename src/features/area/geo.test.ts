import { describe, expect, test } from 'bun:test'
import { type City, cityBySlug } from '@/features/city'
import { makeSummary } from '../../../test/fixtures'
import { droppedPin, isInsideCity, nearestId, poiCollection } from './geo'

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

describe('poiCollection', () => {
  test('puts longitude first, as GeoJSON wants', () => {
    const poi = makeSummary('1', {})
    const [feature] = poiCollection([poi], 'en').features
    expect(feature?.geometry.coordinates).toEqual([poi.location.lon, poi.location.lat])
    expect(feature?.properties.id).toBe('1')
  })
})

test('a tap between dots means the nearest one', () => {
  const places = [
    { id: 'far', at: { x: 20, y: 0 } },
    { id: 'near', at: { x: 6, y: 0 } },
  ]
  expect(nearestId(places, { x: 10, y: 0 })).toBe('near')
  expect(nearestId([], { x: 10, y: 0 })).toBeUndefined()
})

test('droppedPin keeps the coordinates', () => {
  expect(droppedPin(52.4, 16.9)).toEqual({ name: 'Pin on the map', lat: 52.4, lon: 16.9 })
})
