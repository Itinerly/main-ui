import { expect, test } from 'bun:test'
import { cityBySlug } from './cities'
import { served } from './served'

const cities = [cityBySlug('poznan'), cityBySlug('krakow')].filter((c) => !!c)

test('only the cities the backend serves can be picked, with their place counts', () => {
  const backend = [{ slug: 'poznan', name: 'Poznań', timezone: 'Europe/Warsaw', place_count: 188 }]
  expect(served(cities, backend).map((c) => [c.available, c.placeCount])).toEqual([
    [true, 188],
    [false, undefined],
  ])
})

test("the app's own list stands until the backend answers", () => {
  expect(served(cities, undefined).map((c) => c.available)).toEqual([true, true])
})
