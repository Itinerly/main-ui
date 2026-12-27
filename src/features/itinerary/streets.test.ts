import { expect, test } from 'bun:test'
import type { LngLat } from '@/features/map'
import { buildStreets, type Streets, wayBetween } from './streets'

// About 700 m by 1100 m: along the bottom, then up the right side.
const bottom: LngLat[] = [
  [16.9, 52.4],
  [16.91, 52.4],
]
const right: LngLat[] = [
  [16.91, 52.4],
  [16.91, 52.41],
]

test('a way follows the streets around the corner, not the straight line', () => {
  const streets = buildStreets([bottom, right]) as Streets
  const way = wayBetween(streets, [16.9, 52.4], [16.91, 52.41])
  expect(way[0]).toEqual([16.9, 52.4])
  expect(way.length).toBeGreaterThan(20)
  for (const [lon, lat] of way) {
    expect(Math.abs(lat - 52.4) < 0.0002 || Math.abs(lon - 16.91) < 0.0002).toBe(true)
  }
})

test('a street that ends halfway along another is joined to it', () => {
  const side: LngLat[] = [
    [16.905, 52.40005],
    [16.905, 52.405],
  ]
  const way = wayBetween(buildStreets([bottom, side]) as Streets, [16.9, 52.4], [16.905, 52.405])
  expect(way.length).toBeGreaterThan(20)
})

test('a street joined to nothing is left out, so there is always a way', () => {
  const alone: LngLat[] = [
    [16.95, 52.45],
    [16.951, 52.45],
  ]
  const way = wayBetween(
    buildStreets([bottom, right, alone]) as Streets,
    [16.95, 52.45],
    [16.9, 52.4],
  )
  expect(way.length).toBeGreaterThan(20)
  expect(buildStreets([])).toBeNull()
})
