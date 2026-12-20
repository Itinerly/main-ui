import { describe, expect, test } from 'bun:test'
import type { ItineraryResponse, LegResponse, ScheduledStopResponse, SolutionResponse } from '@/api'
import { onDay, placesOf, toMultiDayPlan, toPath, toPlan } from './model'

function stop(id: string, lat: number, lon: number, at: string, visit = 0): ScheduledStopResponse {
  return {
    node_id: id,
    name: id,
    arrival_time: at,
    departure_time: at,
    visit_duration_minutes: visit,
    wait_minutes: 0,
    lat,
    lon,
  }
}

function walk(from: string, to: string, path: number[][]): LegResponse {
  return {
    source_id: from,
    target_id: to,
    transit_mode: 'WALK',
    travel_time_minutes: 5,
    distance_meters: 400,
    geometry: path,
    is_transit: false,
    is_fallback: false,
  }
}

function solution(startId: string, places: string[], utility: number): SolutionResponse {
  const ids = [startId, ...places, startId]
  return {
    id: places.join('-'),
    route: ids,
    schedule: ids.map((id, i) =>
      stop(
        id,
        52.4 + i * 0.01,
        16.9 + i * 0.01,
        `2026-12-05T${String(9 + i).padStart(2, '0')}:00:00Z`,
        60,
      ),
    ),
    // The second hop failed to route: an empty list.
    legs: ids.slice(0, -1).map((id, i) =>
      i === 1
        ? []
        : [
            walk(id, ids[i + 1] as string, [
              [52.4, 16.9],
              [52.41, 16.91],
            ]),
          ],
    ),
    hop_routing: ids.slice(0, -1).map((_, i) => (i === 1 ? 'unrouted' : 'routed')),
    skipped_must_visit: [],
    total_utility: utility,
    total_travel_time_minutes: 30,
    total_visit_time_minutes: 120,
    total_wait_time_minutes: 0,
    total_walking_time_minutes: 20,
    total_transfers: 0,
    solved: true,
    solver_name: 'test',
  }
}

const answer = (alternatives: SolutionResponse[]): ItineraryResponse => ({
  alternatives,
  personalization: { searches: [] },
})

describe('toPlan', () => {
  const plan = toPlan(
    answer([solution('uuid-a', ['castle', 'park'], 10), solution('uuid-b', ['museum'], 20)]),
  )
  const day = plan.alternatives[0]?.days[0]

  test('names start, end and numbers the places', () => {
    expect(day?.stops.map((s) => [s.kind, s.number])).toEqual([
      ['start', null],
      ['place', 1],
      ['place', 2],
      ['end', null],
    ])
  })

  test('an unrouted hop has no legs but keeps its time from the schedule', () => {
    expect(day?.hops.map((hop) => hop.routed)).toEqual([true, false, true])
    const hop = day?.hops[1]
    expect(hop?.legs).toEqual([])
    expect(hop?.minutes).toBe(60)
  })

  test("routes keep the backend's order, which numbers them, and its ids", () => {
    expect(plan.alternatives.map((a) => [a.id, a.number])).toEqual([
      ['castle-park', 1],
      ['museum', 2],
    ])
  })
})

describe('toMultiDayPlan', () => {
  const plan = toMultiDayPlan({
    alternatives: [
      {
        id: 'castle-park-museum',
        days: [solution('a', ['castle'], 5), solution('a', ['park', 'museum'], 7)],
        skipped_must_visit: ['zoo'],
        total_utility: 12,
        total_travel_time_minutes: 60,
        total_visit_time_minutes: 240,
        total_wait_time_minutes: 0,
        total_walking_time_minutes: 40,
        total_transfers: 0,
        solved: true,
        solver_name: 'test',
      },
    ],
    personalization: { searches: [] },
  })
  const [trip] = plan.alternatives

  test('keeps every day of a trip in one alternative', () => {
    expect(plan.alternatives).toHaveLength(1)
    expect(trip?.days.map((day) => placesOf([day]).map(({ id }) => id))).toEqual([
      ['castle'],
      ['park', 'museum'],
    ])
  })

  test('keeps the must-visit places that fit on none of the days', () => {
    expect(trip?.skipped).toEqual(['zoo'])
  })

  test('counts the places and totals of the whole trip', () => {
    expect(trip?.totals.places).toBe(3)
    expect(trip?.totals.visitMinutes).toBe(240)
  })

  test("keeps each day's own places, score and totals", () => {
    if (!trip) throw new Error('no trip')
    expect(onDay(trip, 1)).toMatchObject({ score: 7, totals: { places: 2, visitMinutes: 120 } })
    expect(onDay(trip, null).score).toBe(12)
  })
})

describe('toPath', () => {
  test('swaps each [lat, lon] to GeoJSON [lon, lat]', () => {
    expect(
      toPath([
        [52.4, 16.9],
        [52.41, 16.91],
      ]),
    ).toEqual([
      [16.9, 52.4],
      [16.91, 52.41],
    ])
  })

  test('drops points that are not exactly two finite numbers, and is empty without geometry', () => {
    const path = toPath([
      [52.4],
      [52.4, 16.9, 80],
      [Number.NaN, 16.9],
      [52.4, Number.POSITIVE_INFINITY],
      [52.5, 17],
    ])
    expect(path).toEqual([[17, 52.5]])
    expect(toPath(null)).toEqual([])
  })
})
