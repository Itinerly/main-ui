import { describe, expect, test } from 'bun:test'
import { fitted, restingSnap, sheetPage, snapHeightPx } from './sheet'

const SCREEN_PX = 800
const solved = { solving: false, routes: 3 }

describe('the sheet a page gets on phones', () => {
  test.each(['/plan', '/plan/places', '/explore'])('%s covers the map', (pathname) => {
    const page = sheetPage(pathname, solved)
    expect(snapHeightPx(page.initial, page, SCREEN_PX)).toBe(SCREEN_PX)
  })

  test('the map shows once a plan is being solved, and above its routes', () => {
    for (const plan of [{ solving: true, routes: 0 }, solved]) {
      const page = sheetPage('/plan/results', plan)
      expect(snapHeightPx(page.initial, page, SCREEN_PX)).toBe(SCREEN_PX / 2)
    }
  })

  test('a plan without routes has nothing to show on the map', () => {
    expect(sheetPage('/plan/results', { solving: false, routes: 0 }).initial).toBe('full')
  })

  test('an open route is a page of its own, so the list opens at its own height again', () => {
    const [list, route] = ['/plan/results', '/plan/results/2'].map((p) => sheetPage(p, solved))
    expect(list?.key).not.toBe(route?.key)
  })
})

describe('a sheet at half', () => {
  const page = sheetPage('/plan/results', solved)

  test('grows to show all of a page that nearly fits', () => {
    expect(snapHeightPx('half', fitted(page, 430, SCREEN_PX), SCREEN_PX)).toBeGreaterThan(430)
  })

  test('stays at half for a page that fits already, or that would leave no map', () => {
    for (const contentPx of [0, 200, 700]) expect(fitted(page, contentPx, SCREEN_PX)).toBe(page)
  })
})

describe('letting go of the sheet', () => {
  const page = sheetPage('/plan/results', solved)
  const rest = (heightPx: number, velocity = 0) => restingSnap(heightPx, velocity, page, SCREEN_PX)

  test('it goes to the nearest height', () => {
    expect(rest(150)).toBe('peek')
    expect(rest(360)).toBe('half')
    expect(rest(700)).toBe('full')
  })

  test('a flick carries it on to the next one', () => {
    expect(rest(420, 1.5)).toBe('full')
    expect(rest(380, -1.5)).toBe('peek')
  })
})
