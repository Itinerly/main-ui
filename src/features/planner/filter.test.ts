import { describe, expect, test } from 'bun:test'
import { makePoi, makeRoute } from '../../../test/fixtures'
import { pickRoutes, visitHours, whyNoRoute } from './filter'

const place = (id: string) => ({ id, name: id })
const [ab, bc, ac] = [makeRoute(['a', 'b']), makeRoute(['b', 'c']), makeRoute(['a', 'c'])] as const
const routes = [ab, bc, ac]

describe('pickRoutes', () => {
  test('keeps every route when nothing is asked', () => {
    expect(pickRoutes(routes, { must: [], avoid: [] })).toHaveLength(3)
  })

  test('keeps routes with every place that must be in', () => {
    const picked = pickRoutes(routes, { must: [place('a'), place('c')], avoid: [] })
    expect(picked).toEqual([ac])
  })

  test('drops routes with a place to avoid', () => {
    const picked = pickRoutes(routes, { must: [], avoid: [place('b')] })
    expect(picked).toEqual([ac])
  })

  test('shows at most three', () => {
    const many = Array.from({ length: 6 }, () => makeRoute(['a']))
    expect(pickRoutes(many, { must: [], avoid: [] })).toHaveLength(3)
  })
})

describe('whyNoRoute', () => {
  const pois = [
    makePoi('a', { visit_duration: { min_m: 30, avg_m: 90, max_m: 120 } }),
    makePoi('z'),
  ]

  test('names the required places when none of the routes has them all', () => {
    const why = whyNoRoute(routes, { must: [place('a'), place('z')], avoid: [] }, pois)
    // 90 minutes for a, the default 45 for z: two hours, rounded up.
    expect(why).toEqual({ kind: 'must', hoursNeeded: 3, count: 2 })
  })

  test('names the places to avoid when every route passes one', () => {
    // One of them is free of it, so the avoid list is not what is wrong.
    expect(whyNoRoute(routes, { must: [], avoid: [place('a')] }, pois).kind).toBe('none')
    const withA = [makeRoute(['a']), makeRoute(['a', 'b'])]
    expect(whyNoRoute(withA, { must: [], avoid: [place('a')] }, pois).kind).toBe('avoid')
  })

  test('has nothing to blame when the backend found no route at all', () => {
    expect(whyNoRoute([], { must: [], avoid: [] }, pois).kind).toBe('none')
  })
})

test('visit hours round up and are at least one', () => {
  expect(visitHours([place('q')], [])).toBe(1)
})
