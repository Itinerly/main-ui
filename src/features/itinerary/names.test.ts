import { describe, expect, test } from 'bun:test'
import { translator } from '@/shared/i18n'
import { makeRoute, makeSummary } from '../../../test/fixtures'
import { nameStops, routeNames as namesFor, routeLetter } from './names'

const t = translator('en')
const routeNames: typeof namesFor extends (a: infer R, b: infer P, ...rest: never[]) => infer O
  ? (routes: R, pois: P) => O
  : never = (routes, pois) => namesFor(routes, pois, t)

describe('routeNames', () => {
  test('the route with the most places is the one with most sights', () => {
    const names = routeNames([makeRoute(['a', 'b', 'c']), makeRoute(['d', 'e'])], [])
    expect(names[0]).toBe('Most sights')
  })

  test('a route that walks clearly less is named for it', () => {
    const names = routeNames([makeRoute(['a', 'b'], 90), makeRoute(['c', 'd'], 40)], [])
    expect(names).toEqual(['Route A', 'Least walking'])
  })

  test('a route with the most parks is green', () => {
    const park = makeSummary('p', { categories: ['park_garden'] })
    const names = routeNames([makeRoute(['a', 'b'], 40), makeRoute(['p', 'b'], 40)], [park])
    expect(names).toEqual(['Route A', 'Green and slow'])
  })

  test('a lone route is just a route', () => {
    expect(routeNames([makeRoute(['a'])], [])).toEqual(['Route A'])
  })
})

test('letters follow the list', () => {
  expect([0, 1, 2].map(routeLetter)).toEqual(['A', 'B', 'C'])
})

test('stops are named in the language of the interface, whatever the solver called them', () => {
  const route = makeRoute(['a', 'gone'])
  const pois = [makeSummary('a', { name_en: 'Freedom Square', name_pl: 'Plac Wolności' })]
  const namesIn = (lang: 'en' | 'pl') => nameStops(route, pois, lang).stops.map((s) => s.name)
  expect(namesIn('pl')).toEqual(['Plac Wolności', 'gone'])
  expect(namesIn('en')).toEqual(['Freedom Square', 'gone'])
})
