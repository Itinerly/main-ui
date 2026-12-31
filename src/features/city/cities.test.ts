import { expect, test } from 'bun:test'
import {
  CITIES,
  type City,
  cityBySlug,
  cityName,
  pointName,
  searchCities,
  searchStartPoints,
} from './cities'

test('finds a city without its accents', () => {
  expect(searchCities('wroclaw').map((c) => c.name)).toEqual(['Wrocław'])
  expect(searchCities('POZN').map((c) => c.name)).toEqual(['Poznań'])
})

test('lists every city for an empty search', () => {
  expect(searchCities('')).toHaveLength(7)
})

test('only the cities with a routing graph and loaded places can be planned in', () => {
  expect(
    searchCities('')
      .filter((c) => c.available)
      .map((c) => c.slug),
  ).toEqual(['poznan', 'wroclaw', 'krakow', 'gdansk', 'greater-london', 'barcelona', 'roma'])
})

test('every start point has a Polish name, and a name that is not one of them stays', () => {
  for (const { name } of CITIES.flatMap((c) => c.startPoints)) {
    expect(pointName(name, 'pl')).not.toBe(name)
    expect(pointName(name, 'en')).toBe(name)
  }
  expect(pointName('Teatr Wielki', 'pl')).toBe('Teatr Wielki')
})

test('a start point is found by its name in either language', () => {
  const poznan = CITIES[0] as City
  const found = (query: string) => searchStartPoints(poznan, query).map((p) => p.name)
  expect(found('rynek')).toEqual(['Old Market Square'])
  expect(found('market')).toEqual(['Old Market Square'])
  expect(found('')).toHaveLength(poznan.startPoints.length)
})

test('shows London and Rome by their Polish names in Polish, and finds them by either', () => {
  const london = cityBySlug('greater-london')
  const rome = cityBySlug('roma')
  expect(london && cityName(london, 'en')).toBe('London')
  expect(london && cityName(london, 'pl')).toBe('Londyn')
  expect(rome && cityName(rome, 'pl')).toBe('Rzym')
  expect(searchCities('Londyn').map((c) => c.slug)).toEqual(['greater-london'])
  expect(searchCities('rzym').map((c) => c.slug)).toEqual(['roma'])
})
