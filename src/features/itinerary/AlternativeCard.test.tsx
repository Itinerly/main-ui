import { afterEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { makePoi, renderInCity } from '../../../test/fixtures'
import { AlternativeCard } from './AlternativeCard'
import type { Alternative, Day, Stop } from './model'

const totals = (places: number, visitMinutes: number) => ({
  places,
  visitMinutes,
  travelMinutes: 40,
  walkingMinutes: 25,
  waitMinutes: 0,
})

const stop = (name: string, number: number | null): Stop => ({
  id: name,
  name,
  kind: number === null ? 'start' : 'place',
  number,
  position: null,
  arrival: '',
  departure: '',
  visitMinutes: 60,
  waitMinutes: 0,
})

const day = (names: string[], score: number): Day => ({
  notice: null,
  hops: [],
  stops: [stop('Your start', null), ...names.map((name, i) => stop(name, i + 1))],
  score,
  totals: totals(names.length, names.length * 75),
})

const friday = day(['Imperial Castle', 'Citadel Park'], 81.6)
const saturday = day(['Palm House'], 20)

const oneDay: Alternative = {
  id: 'abc',
  number: 2,
  score: friday.score,
  totals: friday.totals,
  days: [friday],
  skipped: [],
}
const trip: Alternative = {
  ...oneDay,
  score: 101.6,
  totals: totals(3, 225),
  days: [friday, saturday],
}

function renderCard(
  alternative: Alternative,
  day: number | null = null,
  { inView = false, onView = () => {}, onOpen = () => {} } = {},
) {
  const dates = ['2026-12-11', '2026-12-12'].slice(0, alternative.days.length)
  renderInCity(
    <AlternativeCard
      alternative={alternative}
      name="Most parks"
      dates={dates}
      day={day}
      letter="B"
      href="/x"
      inView={inView}
      onView={onView}
      onOpen={onOpen}
    />,
    [makePoi('New Zoo')],
  )
}

const listed = () => screen.getAllByRole('listitem').map((li) => li.textContent)
const stats = () => screen.getAllByRole('definition').map((dd) => dd.textContent)

afterEach(cleanup)

describe('AlternativeCard', () => {
  test('shows its name, its score, its places in order and its totals', () => {
    renderCard(oneDay)
    expect(screen.getByRole('heading', { name: 'Most parks' })).toBeDefined()
    expect(screen.getByText('Score 82')).toBeDefined()
    expect(listed()).toEqual(['1Imperial Castle', '2Citadel Park'])
    expect(screen.queryByText('Your start')).toBeNull()
    expect(stats()).toEqual(['2', '2h 30m', '40 min', '25 min'])
  })

  test("a whole trip lists each day's places on a row of its own, with the trip's totals", () => {
    renderCard(trip)
    expect(listed()).toEqual(['Fri 11Imperial Castle · Citadel Park', 'Sat 12Palm House'])
    expect(screen.getByText('Score 102')).toBeDefined()
    expect(stats()[0]).toBe('3')
  })

  test("one day of a trip shows only that day's places, score and totals", () => {
    renderCard(trip, 1)
    expect(listed()).toEqual(['1Palm House'])
    expect(screen.getByText('Score 20')).toBeDefined()
    expect(stats()).toEqual(['1', '1h 15m', '40 min', '25 min'])
  })

  test('says so when a day has no places', () => {
    renderCard({ ...trip, days: [friday, day([], 0)] })
    expect(listed()[1]).toBe('Sat 12No places fit this day')
  })

  test('names the must-visit places it leaves out, on every day of a trip', () => {
    renderCard(oneDay)
    expect(screen.queryByText(/left out/)).toBeNull()
    cleanup()
    renderCard({ ...trip, skipped: ['New Zoo'] }, 1)
    expect(screen.getByText('1 must-visit place left out: New Zoo')).toBeDefined()
  })

  test('a click brings it into view, and one more opens it', () => {
    const onView = mock(() => {})
    const onOpen = mock(() => {})
    renderCard(oneDay, null, { onView, onOpen })
    fireEvent.click(screen.getByRole('link'), { detail: 1 })
    expect(onView).toHaveBeenCalledWith('abc')
    expect(onOpen).not.toHaveBeenCalled()

    cleanup()
    renderCard(oneDay, null, { inView: true, onView, onOpen })
    fireEvent.click(screen.getByRole('link'), { detail: 1 })
    expect(onOpen).toHaveBeenCalledWith('abc')
  })

  test('the keyboard opens it at once', () => {
    const onOpen = mock(() => {})
    renderCard(oneDay, null, { onOpen })
    fireEvent.click(screen.getByRole('link'), { detail: 0 })
    expect(onOpen).toHaveBeenCalledWith('abc')
  })
})
