import { describe, expect, test } from 'bun:test'
import { makeSummary } from '../../../test/fixtures'
import { placeName, searchPlaces } from './places'

const pois = [
  makeSummary('1', { name_en: 'Royal Castle', name_pl: 'Zamek Królewski' }),
  makeSummary('2', { name_en: 'Imperial Castle', name_pl: 'Zamek Cesarski' }),
  makeSummary('3', { name_en: null, name_pl: 'Stary Browar' }),
]

describe('searchPlaces', () => {
  test('finds by either name, ignoring case and accents', () => {
    expect(searchPlaces(pois, 'krolewski').map((p) => p.id)).toEqual(['1'])
    expect(searchPlaces(pois, 'BROWAR').map((p) => p.id)).toEqual(['3'])
  })

  test('puts names that start with it first', () => {
    expect(searchPlaces(pois, 'castle').map((p) => p.id)).toEqual(['1', '2'])
    expect(searchPlaces(pois, 'imp').map((p) => p.id)).toEqual(['2'])
  })

  test('leaves out places already picked, and finds nothing for nothing', () => {
    expect(searchPlaces(pois, 'castle', { exclude: ['1'] }).map((p) => p.id)).toEqual(['2'])
    expect(searchPlaces(pois, '  ')).toEqual([])
  })
})

test('a place without an English name goes by its own', () => {
  expect(placeName(pois[2] as (typeof pois)[number])).toBe('Stary Browar')
})
