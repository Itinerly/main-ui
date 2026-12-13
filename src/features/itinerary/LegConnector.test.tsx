import { afterEach, describe, expect, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import { LegConnector } from './LegConnector'
import type { Hop, Leg } from './model'

const walk: Leg = {
  mode: 'walk',
  vehicle: null,
  minutes: 6,
  meters: 450,
  path: [],
  estimated: false,
  line: null,
}

const tram: Leg = {
  mode: 'ride',
  vehicle: 'Tram',
  minutes: 13,
  meters: 2400,
  path: [],
  estimated: false,
  line: {
    name: '8',
    color: null,
    headsign: 'Miłostowo',
    fromStop: 'Plac Wielkopolski',
    toStop: 'Katedra',
  },
}

const hop = (legs: Leg[], minutes = 6): Hop => ({
  fromId: 'a',
  toId: 'b',
  legs,
  minutes,
  meters: legs.reduce((sum, leg) => sum + leg.meters, 0),
})

afterEach(cleanup)

describe('LegConnector', () => {
  test('a walk says how long and how far', () => {
    render(<LegConnector hop={hop([walk])} />)
    expect(screen.getByText('Walk · 6 min · 450 m')).toBeDefined()
  })

  test('a ride shows its line, time, distance, direction and stops', () => {
    render(<LegConnector hop={hop([walk, tram], 19)} />)
    expect(screen.getByText('8')).toBeDefined()
    expect(screen.getByText(/Tram · 13 min · 2.4 km/)).toBeDefined()
    expect(screen.getByText('towards Miłostowo · Plac Wielkopolski → Katedra')).toBeDefined()
    expect(screen.getByText('Walk · 6 min · 450 m')).toBeDefined()
  })

  test('a hop with no route says so', () => {
    render(<LegConnector hop={hop([], 25)} />)
    expect(screen.getByText('No route found · about 25 min')).toBeDefined()
  })

  test('an estimated hop warns that it was not routed', () => {
    render(<LegConnector hop={hop([{ ...walk, estimated: true }])} />)
    expect(screen.getByText('Estimated: part of this was not routed.')).toBeDefined()
  })
})
