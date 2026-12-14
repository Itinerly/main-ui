import { describe, expect, test } from 'bun:test'
import type { Poi, PoiCategory } from '@/api'
import { makeRoute, noTotals } from '../../../test/fixtures'
import type { Alternative, Stop } from './model'
import { routeNames } from './routeNames'

const poi = (id: string, category: PoiCategory) =>
  ({ id, categories: [category], name_en: id }) as Poi

/** Best known first. */
const POIS = [
  poi('Castle', 'landmark'),
  poi('Town Hall', 'landmark'),
  poi('Citadel', 'historical_site'),
  poi('Old Zoo', 'wildlife'),
  poi('Wilson Park', 'park_garden'),
  poi('Botanical Garden', 'park_garden'),
  poi('National Museum', 'museum'),
]

function route(number: number, places: string[], walkingMinutes: number): Alternative {
  const totals = { ...noTotals, places: places.length, walkingMinutes }
  const stops = places.map((name) => ({ id: name, name, kind: 'place' }) as Stop)
  return {
    ...makeRoute(number),
    totals,
    days: [{ stops, hops: [], notice: null, score: 0, totals }],
  }
}

const names = (routes: Alternative[], pois = POIS) => [...routeNames(routes, pois).values()]

describe('routeNames', () => {
  test('names a route by what it has more of, or less of, than every other', () => {
    expect(
      names([
        route(1, ['Castle', 'Town Hall', 'Citadel'], 80),
        route(2, ['Castle', 'Town Hall'], 40),
        route(3, ['Castle', 'Wilson Park'], 80),
        route(4, ['Castle', 'National Museum'], 80),
      ]),
    ).toEqual(['Most sights', 'Least walking', 'Most parks', 'Most museums'])
  })

  test('one route that is best at everything takes one name; the rest go by a place of their own', () => {
    expect(
      names([
        route(1, ['Castle', 'Town Hall', 'National Museum'], 40),
        route(2, ['Castle', 'Old Zoo'], 80),
        route(3, ['Castle', 'Citadel'], 90),
      ]),
    ).toEqual(['Most sights', 'Via Old Zoo', 'Via Citadel'])
  })

  test('of several places of its own, the best known names it', () => {
    expect(
      names([route(1, ['Old Zoo', 'Citadel'], 60), route(2, ['Castle', 'Town Hall'], 60)]),
    ).toEqual(['Via Citadel', 'Via Castle'])
  })

  test('a tie, or a few minutes less walking, is not a difference worth a name', () => {
    expect(names([route(1, ['Castle'], 60), route(2, ['Castle'], 57)])).toEqual([
      'Route 1',
      'Route 2',
    ])
  })

  test('a route with nothing to compare with keeps its number', () => {
    expect(names([route(1, ['Castle'], 60)])).toEqual(['Route 1'])
  })

  test('without the places loaded, it goes by the totals alone', () => {
    expect(names([route(1, ['Castle', 'Citadel'], 60), route(2, ['Old Zoo'], 60)], [])).toEqual([
      'Most sights',
      'Route 2',
    ])
  })
})
