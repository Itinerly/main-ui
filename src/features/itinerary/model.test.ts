import { describe, expect, test } from 'bun:test'
import { solution } from '../../../test/fixtures'
import { routeLine, toPath, toRoute, toRoutes } from './model'

describe('toRoute', () => {
  const route = toRoute(solution)

  test("the first and last scheduled stop are the traveller's own start and end", () => {
    expect(route?.stops.map((s) => s.name)).toEqual(['Royal Castle', 'Fara Church'])
    expect(route?.stops.map((s) => s.number)).toEqual([1, 2])
    expect(route?.start.at).toBe('2026-12-22T10:00:00+01:00')
    expect(route?.end.at).toBe('2026-12-22T12:10:00+01:00')
  })

  test("coordinates are flipped from the backend's [lat, lon] to GeoJSON [lon, lat]", () => {
    expect(route?.stops[0]?.position).toEqual([16.93, 52.41])
    expect(route?.hops[0]?.legs[0]?.path[0]).toEqual([16.9, 52.4])
  })

  test('there is a hop to every stop and one back to the end', () => {
    expect(route?.hops.map((h) => h.meters)).toEqual([800, 600, 900])
  })

  test('the whole route takes from leaving the start to reaching the end', () => {
    expect(route?.totals.minutes).toBe(130)
  })

  test('a visit starts when the place opens, not when the traveller gets there', () => {
    const [start, first, ...rest] = solution.schedule
    if (!start || !first) throw new Error('fixture has no stops')
    const waiting = { ...solution, schedule: [start, { ...first, wait_minutes: 20 }, ...rest] }
    const stop = toRoute(waiting)?.stops[0]
    expect(Date.parse(stop?.arrival ?? '')).toBe(Date.parse(first.arrival_time) + 20 * 60_000)
    expect(stop?.waitMinutes).toBe(20)
  })

  test('a schedule with no stops between start and end is still a route', () => {
    const empty = { ...solution, schedule: solution.schedule.slice(0, 2) }
    expect(toRoute(empty)?.stops).toEqual([])
  })

  test('an empty schedule is no route', () => {
    expect(toRoutes([{ ...solution, schedule: [] }])).toEqual([])
  })
})

describe('toPath', () => {
  test('drops points that are not two numbers', () => {
    expect(toPath([[52.4, 16.9], [1], [Number.NaN, 2]])).toEqual([[16.9, 52.4]])
  })
})

describe('routeLine', () => {
  test('joins the routed paths hop by hop', () => {
    const route = toRoute(solution)
    expect(route && routeLine(route)).toHaveLength(6)
  })

  test('crosses a hop with no path in a straight line, so the line has no gap', () => {
    const route = toRoute({ ...solution, legs: [[], [], []] })
    expect(route && routeLine(route)).toHaveLength(6)
  })
})

test('keeps that a day has no timetable of its own', () => {
  expect(toRoute(solution)?.timetableNotice).toBeUndefined()
  const notice = { day: '2027-01-05', routed_on: '2026-12-29', message: 'No timetable yet.' }
  expect(toRoute({ ...solution, timetable_notice: notice })?.timetableNotice).toEqual({
    routedOn: '2026-12-29',
  })
})
