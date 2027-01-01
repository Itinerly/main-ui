import { describe, expect, test } from 'bun:test'
import { makeSummary } from '../../../test/fixtures'
import { browsePlaces, categoryCounts } from './browse'

const pois = [
  makeSummary('castle', { name_en: 'Royal Castle', categories: ['museum', 'landmark'] }),
  makeSummary('fara', { name_en: 'Fara Church', categories: ['religious_site'] }),
  makeSummary('gate', { name_en: 'Castle Gate', categories: ['landmark'] }),
]
const ids = (found: typeof pois) => found.map((p) => p.id)

describe('browsePlaces', () => {
  test('shows every place until something is asked for', () => {
    expect(ids(browsePlaces(pois, ' ', []))).toEqual(['castle', 'fara', 'gate'])
  })

  test('shows places of any of the kinds picked', () => {
    expect(ids(browsePlaces(pois, '', ['museum', 'religious_site']))).toEqual(['castle', 'fara'])
  })

  test('searches within the kinds picked', () => {
    expect(ids(browsePlaces(pois, 'castle', []))).toEqual(['gate', 'castle'])
    expect(ids(browsePlaces(pois, 'castle', ['museum']))).toEqual(['castle'])
  })

  test('a search is not cut short', () => {
    const many = Array.from({ length: 20 }, (_, i) => makeSummary(`Park ${i}`))
    expect(browsePlaces(many, 'park', [])).toHaveLength(20)
  })
})

test('the most common kinds come first, and a place counts in each of its kinds', () => {
  expect(categoryCounts(pois)).toEqual([
    { category: 'landmark', count: 2 },
    { category: 'museum', count: 1 },
    { category: 'religious_site', count: 1 },
  ])
})
