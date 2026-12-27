import { expect, test } from 'bun:test'
import { makePoi } from '../../../test/fixtures'
import { googleQuery, isSamePlace } from './google'

const poi = makePoi('fara', {
  location: { lat: 52.4065, lon: 16.9343 },
  google_maps_url: 'https://www.google.com/maps/search/?api=1&query=Fara%2C+Klasztorna+11',
})
const at = (lat: number, lng: number) => ({ location: { toJSON: () => ({ lat, lng }) } })

test('a place is looked up by the name and address of its Google Maps link', () => {
  expect(googleQuery(poi)).toBe('Fara, Klasztorna 11')
  expect(googleQuery(makePoi('x'))).toBeNull()
})

test('only a place found where ours is counts as the same', () => {
  expect(isSamePlace(poi, at(52.4067, 16.9345))).toBe(true)
  expect(isSamePlace(poi, at(52.2297, 21.0122))).toBe(false)
  expect(isSamePlace(poi, { location: null })).toBe(false)
  expect(isSamePlace(poi, undefined)).toBe(false)
})
