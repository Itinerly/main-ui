import { describe, expect, test } from 'bun:test'
import type { Poi, PoiCategory } from '@/api'
import type { Alternative, Stop } from './model'
import { routeNames } from './routeNames'

const poi = (id: string, category: PoiCategory, sitelinks = 0) =>
  ({
    id,
    categories: [category],
    name_en: id,
    statistics: { wikidata_sitelinks: sitelinks },
  }) as Poi

const POIS = [
  poi('Castle', 'landmark', 50),
  poi('Town Hall', 'landmark', 40),
  poi('Old Zoo', 'wildlife', 5),
  poi('Citadel', 'historical_site', 20),
  poi('Wilson Park', 'park_garden'),
  poi('Botanical Garden', 'park_garden'),
  poi('National Museum', 'museum'),
]

function route(number: number, places: string[], walkingMinutes: number): Alternative {
  const totals = {
    places: places.length,
    visitMinutes: 0,
    travelMinutes: walkingMinutes,
    walkingMinutes,
    waitMinutes: 0,
    transfers: 0,
  }
  const stops = places.map((name) => ({ id: name, name, kind: 'place' }) as Stop)
  return {
    id: String(number),
    number,
    score: 0,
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
