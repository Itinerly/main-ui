import { describe, expect, test } from 'bun:test'
import type { PoiCategory } from '@/api'
import { makeSummary } from '../../../test/fixtures'
import { browsePlaces, categoryCounts } from './browse'

const pois = [
  makeSummary('castle', { name_en: 'Royal Castle', categories: ['museum', 'landmark'] }),
  makeSummary('fara', { name_en: 'Fara Church', categories: ['religious_site'] }),
  makeSummary('gate', { name_en: 'Castle Gate', categories: ['landmark'] }),
]
const ALL = { top: false, categories: [] }
const only = (...categories: PoiCategory[]) => ({ top: false, categories })
const ids = (found: typeof pois) => found.map((p) => p.id)

describe('browsePlaces', () => {
  test('shows every place until something is asked for', () => {
    expect(ids(browsePlaces(pois, ' ', ALL))).toEqual(['castle', 'fara', 'gate'])
  })

  test('shows places of any of the kinds picked', () => {
    expect(ids(browsePlaces(pois, '', only('museum', 'religious_site')))).toEqual([
      'castle',
      'fara',
    ])
  })

  test('searches within the kinds picked', () => {
    expect(ids(browsePlaces(pois, 'castle', ALL))).toEqual(['gate', 'castle'])
    expect(ids(browsePlaces(pois, 'castle', only('museum')))).toEqual(['castle'])
  })

  test('puts the most popular first, and can keep the recommended only', () => {
    const ranked = [
      makeSummary('a', { popularity: 1, recommended: true }),
      makeSummary('b', { popularity: 9 }),
      makeSummary('c', { popularity: 5, recommended: true }),
    ]
    expect(ids(browsePlaces(ranked, '', ALL))).toEqual(['b', 'c', 'a'])
    expect(ids(browsePlaces(ranked, '', { top: true, categories: [] }))).toEqual(['c', 'a'])
    // A search is not held to the recommended ones.
    expect(ids(browsePlaces(ranked, 'b', { top: true, categories: [] }))).toEqual(['b'])
  })

  test('a search is not cut short', () => {
    const many = Array.from({ length: 20 }, (_, i) => makeSummary(`Park ${i}`))
    expect(browsePlaces(many, 'park', ALL)).toHaveLength(20)
  })
})

test('the most common kinds come first, and a place counts in each of its kinds', () => {
  expect(categoryCounts(pois)).toEqual([
    { category: 'landmark', count: 2 },
    { category: 'museum', count: 1 },
    { category: 'religious_site', count: 1 },
  ])
})
