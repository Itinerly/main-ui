import { describe, expect, test } from 'bun:test'
import { en } from './en'
import { translator } from './index'
import { pl } from './pl'
import { browserLang } from './store'
import type { Message } from './types'

const en_ = translator('en')
const pl_ = translator('pl')

describe('plural forms', () => {
  test('English has one and other', () => {
    expect(en_('summary.stops', { count: 1 })).toBe('1 stop')
    expect(en_('summary.stops', { count: 6 })).toBe('6 stops')
  })

  test('Polish has one, few and many', () => {
    const stops = (count: number) => pl_('summary.stops', { count })
    expect(stops(1)).toBe('1 przystanek')
    expect([2, 3, 4, 22].map(stops)).toEqual([
      '2 przystanki',
      '3 przystanki',
      '4 przystanki',
      '22 przystanki',
    ])
    expect([0, 5, 12, 25].map(stops)).toEqual([
      '0 przystanków',
      '5 przystanków',
      '12 przystanków',
      '25 przystanków',
    ])
  })
})

test('a parameter fills its place, and an unknown one stays visible', () => {
  expect(pl_('prefs.title', { city: 'Poznań' })).toBe('Twój dzień: Poznań')
  expect(pl_('prefs.title')).toBe('Twój dzień: {city}')
})

test('keys built from data are looked up without throwing', () => {
  expect(pl_.opt('vehicle.tram')).toBe('tramwajem')
  expect(en_.opt('vehicle.hovercraft')).toBeNull()
})

describe('dictionaries', () => {
  test('Polish says everything English does, and nothing more', () => {
    expect(Object.keys(pl).sort()).toEqual(Object.keys(en).sort())
  })

  test('every Polish message with forms has all four, and the same parameters as English', () => {
    const params = (m: Message) =>
      [...(typeof m === 'string' ? m : Object.values(m).join(' ')).matchAll(/\{(\w+)\}/g)]
        .map((x) => x[1])
        .filter((p) => p !== 'count' && p !== 'n')
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      const polish: Message = pl[key]
      if (typeof polish !== 'string') {
        expect(Object.keys(polish).sort()).toEqual(['few', 'many', 'one', 'other'])
      }
      expect([...new Set(params(polish))].sort()).toEqual([...new Set(params(en[key]))].sort())
    }
  })
})

describe('browserLang', () => {
  test('the first language the browser asks for that the app has, otherwise English', () => {
    expect(browserLang(['pl-PL', 'en'])).toBe('pl')
    expect(browserLang(['de', 'pl'])).toBe('pl')
    expect(browserLang(['de'])).toBe('en')
    expect(browserLang([])).toBe('en')
  })
})
