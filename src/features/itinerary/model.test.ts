import { describe, expect, test } from 'bun:test'
import type { LegResponse, ScheduledStopResponse, SolutionResponse } from '@/api'
import { sortAlternatives, toPlan } from './model'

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

function walk(from: string, to: string, path: [number, number][]): LegResponse {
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

describe('toPlan', () => {
  const plan = toPlan([
    solution('uuid-a', ['castle', 'park'], 10),
    solution('uuid-b', ['museum'], 20),
  ])
  const first = plan.alternatives[0]
  const day = first?.days[0]

  test('wraps a single-day answer as one day', () => {
    expect(plan.alternatives).toHaveLength(2)
    expect(first?.days).toHaveLength(1)
  })

  test('names start, end and numbers the places', () => {
    expect(day?.stops.map((s) => [s.kind, s.number])).toEqual([
      ['start', null],
      ['place', 1],
      ['place', 2],
      ['end', null],
    ])
  })

  test('gives each hop its own ends instead of relying on list position', () => {
    expect(day?.hops.map((h) => [h.fromId, h.toId])).toEqual([
      ['uuid-a', 'castle'],
      ['castle', 'park'],
      ['park', 'uuid-a'],
    ])
  })

  test('swaps [lat, lon] to GeoJSON [lon, lat]', () => {
    expect(day?.hops[0]?.legs[0]?.path[0]).toEqual([16.9, 52.4])
  })

  test('an unrouted hop has no legs but keeps its time from the schedule', () => {
    const hop = day?.hops[1]
    expect(hop?.legs).toEqual([])
    expect(hop?.minutes).toBe(60)
  })

  test('alternatives are numbered in solver order, which is also their id', () => {
    expect(plan.alternatives.map((a) => [a.id, a.number])).toEqual([
      ['1', 1],
      ['2', 2],
    ])
  })

  test('sorting keeps the solver number, which picks the colour', () => {
    const sorted = sortAlternatives(plan.alternatives, 'score')
    expect(sorted.map((a) => a.number)).toEqual([2, 1])
  })
})
