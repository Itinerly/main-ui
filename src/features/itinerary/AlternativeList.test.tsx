import { afterEach, describe, expect, test } from 'bun:test'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { AlternativeList } from './AlternativeList'
import type { Alternative } from './model'

afterEach(cleanup)

const totals = {
  places: 0,
  visitMinutes: 0,
  travelMinutes: 0,
  walkingMinutes: 0,
  waitMinutes: 0,
  transfers: 0,
}

const trip = (number: number, dayScores: number[]): Alternative => ({
  id: String(number),
  number,
  score: dayScores.reduce((sum, score) => sum + score, 0),
  days: dayScores.map((score) => ({ stops: [], hops: [], notice: null, score, totals })),
  totals,
})

describe('AlternativeList', () => {
  test("keeps the best trip first on every day, whatever that day's scores", () => {
    const plan = { alternatives: [trip(1, [2, 8]), trip(2, [9, 5])], searches: [] }
    const order = (day: number | null) => {
      render(
        <AlternativeList
          plan={plan}
          names={new Map()}
          requested={2}
          dates={['2026-12-11', '2026-12-12']}
          day={day}
          hrefFor={(id) => `/${id}`}
          onOpen={() => {}}
          onEdit={() => {}}
        />,
      )
      const names = screen.getAllByRole('heading').map((h) => h.textContent)
      cleanup()
      return names
    }
    for (const day of [null, 0, 1]) expect(order(day)).toEqual(['Route 2', 'Route 1'])
  })

  test('the best route is in view until the list is scrolled to another', () => {
    const plan = { alternatives: [trip(1, [2]), trip(2, [9])], searches: [] }
    const { container } = render(
      <AlternativeList
        plan={plan}
        names={new Map()}
        requested={2}
        dates={['2026-12-11']}
        day={null}
        hrefFor={(id) => `/${id}`}
        onOpen={() => {}}
        onEdit={() => {}}
      />,
    )
    const inView = () => container.querySelector('[aria-current]')?.getAttribute('href')
    expect(inView()).toBe('/2')

    // Nothing has a size here, so any scroll is past every card.
    const scrollTo = (top: number) => {
      container.scrollTop = top
      fireEvent.scroll(container)
    }
    scrollTo(100)
    expect(inView()).toBe('/1')
    scrollTo(0)
    expect(inView()).toBe('/2')
  })
})
