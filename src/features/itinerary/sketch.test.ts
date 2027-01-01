import { expect, test } from 'bun:test'
import type { LngLat } from '@/features/map'
import { makeSummary } from '../../../test/fixtures'
import { candidates, partOf, sketchStops } from './sketch'

const start: LngLat = [16.9, 52.4]
const places = Array.from({ length: 10 }, (_, i): LngLat => [16.91 + i / 100, 52.4])

test('a sketch goes from the start to the end, and differs from round to round', () => {
  const line = sketchStops(places, start, [17, 52.5], 0)
  expect(line[0]).toEqual(start)
  expect(line.at(-1)).toEqual([17, 52.5])
  expect(sketchStops(places, start, [17, 52.5], 1)).not.toEqual(line)
  expect(sketchStops([], start, start, 0)).toEqual([])
})

test('part of a line ends where its share of the length does', () => {
  const line: LngLat[] = [
    [0, 0],
    [0, 1],
    [0, 4],
  ]
  expect(partOf(line, 0.5)).toEqual([
    [0, 0],
    [0, 1],
    [0, 2],
  ])
  expect(partOf(line, 1)).toEqual(line)
})

test('places of the kinds asked for are used only when there are enough', () => {
  const museums = Array.from({ length: 6 }, (_, i) => makeSummary(`m${i}`))
  const park = makeSummary('p', { categories: ['nature'] })
  expect(candidates([...museums, park], start, ['museum'])).toHaveLength(6)
  expect(candidates([...museums, park], start, ['nature'])).toHaveLength(7)
})
