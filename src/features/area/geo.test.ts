import { describe, expect, test } from 'bun:test'
import { makeSummary } from '../../../test/fixtures'
import { droppedPin, isWithinArea, nearestId, poiCollection } from './geo'

// A square of about 11 by 7 km with a 2 km margin.
const area = {
  city: 'poznan',
  margin_m: 2000,
  boundary: {
    type: 'MultiPolygon' as const,
    coordinates: [
      [
        [
          [16.9, 52.35],
          [17.0, 52.35],
          [17.0, 52.45],
          [16.9, 52.45],
          [16.9, 52.35],
        ],
      ],
    ],
  },
}

describe('isWithinArea', () => {
  test('takes points inside the boundary and within the margin of it', () => {
    expect(isWithinArea(area, { lat: 52.4, lon: 16.95 })).toBe(true)
    expect(isWithinArea(area, { lat: 52.46, lon: 16.95 })).toBe(true)
  })

  test('refuses points beyond the margin', () => {
    expect(isWithinArea(area, { lat: 52.48, lon: 16.95 })).toBe(false)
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
