import { expect, test } from 'bun:test'
import { searchCities } from './cities'

test('finds a city without its accents', () => {
  expect(searchCities('wroclaw').map((c) => c.name)).toEqual(['Wrocław'])
  expect(searchCities('POZN').map((c) => c.name)).toEqual(['Poznań'])
})

test('lists every city for an empty search', () => {
  expect(searchCities('')).toHaveLength(4)
})

test('only Poznań can be planned in, as the backend has one routing graph', () => {
  expect(
    searchCities('')
      .filter((c) => c.available)
      .map((c) => c.slug),
  ).toEqual(['poznan'])
})
