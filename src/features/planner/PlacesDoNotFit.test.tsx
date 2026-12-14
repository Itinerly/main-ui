import { afterEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { makePoi, search as oneDay, renderInCity } from '../../../test/fixtures'
import { PlacesDoNotFit } from './PlacesDoNotFit'
import type { PlanSearch } from './search'

const visit = (minutes: number) => ({
  visit_duration: { min_m: minutes, avg_m: minutes, max_m: minutes },
})
const castle = makePoi('Royal Castle', visit(90))
const museum = makePoi('National Museum', {
  ...visit(150),
  opening_hours: { sunday: [{ start: '10:00', end: '17:00' }] },
})

/** A Friday from 10:00 to 13:00 with both places. */
const search: PlanSearch = {
  ...oneDay,
  days: [{ lat: 52.4, lon: 16.92, from: '10:00', to: '13:00' }],
  places: { [castle.id]: 'must', [museum.id]: 'must' },
}

function show(misfit: 'time' | 'unreachable', over: Partial<PlanSearch> = {}) {
  const onReplan = mock((_: PlanSearch) => {})
  renderInCity(
    <PlacesDoNotFit
      search={{ ...search, ...over }}
      misfit={misfit}
      onBack={() => {}}
      onReplan={onReplan}
    />,
    [castle, museum],
  )
  return onReplan
}

const button = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement
const click = (name: string) => fireEvent.click(button(name))
const alert = () => screen.getByRole('alert').textContent

afterEach(cleanup)

describe('PlacesDoNotFit', () => {
  test('says how long the places take and how much time there is', () => {
    show('time')
    expect(alert()).toContain('These places do not fit')
    expect(alert()).toContain('Your 2 must-visit places take about 4h')
    expect(alert()).toContain('You have 3h.')
  })

  test('points out a place that is closed on the day', () => {
    show('unreachable')
    expect(alert()).toContain('At least one of them is closed, or too far away')
    expect(screen.getAllByText('Closed that day')).toHaveLength(1)
  })

  test('plans again with a longer day and without the removed place, once something changed', () => {
    const onReplan = show('time')
    expect(button('Plan again').disabled).toBe(true)
    click('More hours')
    click('Remove National Museum')
    click('Plan again')
    expect(onReplan.mock.calls[0]?.[0]).toEqual({
      ...search,
      days: [{ lat: 52.4, lon: 16.92, from: '10:00', to: '14:00' }],
      places: { [castle.id]: 'must' },
    })
  })

  test('a day cannot be made to end past midnight, or before it starts', () => {
    show('time', { days: [{ lat: 52.4, lon: 16.92, from: '22:30', to: '23:15' }] })
    expect(button('More hours').disabled).toBe(true)
    expect(button('Fewer hours').disabled).toBe(true)
  })
})
