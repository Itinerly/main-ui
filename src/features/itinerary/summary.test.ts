import { expect, test } from 'bun:test'
import { translator } from '@/shared/i18n'
import { solution } from '../../../test/fixtures'
import { hopLines, type Route, toRoute } from './model'
import { hopSummary } from './summary'

const route = toRoute(solution) as Route

test('each way between places says how long and how far it is', () => {
  const t = translator('pl')
  expect(route.hops.map((hop) => hopSummary(hop, t))).toEqual([
    '10 min · 800 m',
    '10 min · 600 m',
    '10 min · 900 m',
  ])
  expect(hopSummary({ legs: [], minutes: 0, meters: 0 }, t)).toBeNull()
})

test('each has a line of its own, from one place to the next', () => {
  const lines = hopLines(route)
  expect(lines).toHaveLength(3)
  expect(lines[1]).toEqual([
    [16.93, 52.41],
    [16.934, 52.405],
  ])
})
