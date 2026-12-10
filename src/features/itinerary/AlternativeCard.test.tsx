import { afterEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { AlternativeCard } from './AlternativeCard'
import { useHover } from './hover'
import type { Alternative } from './model'

const alternative: Alternative = {
  id: 'abc',
  number: 2,
  score: 81.6,
  totals: {
    places: 2,
    visitMinutes: 150,
    travelMinutes: 40,
    walkingMinutes: 25,
    waitMinutes: 0,
    transfers: 1,
  },
  days: [
    {
      notice: null,
      hops: [],
      stops: [
        {
          id: 's',
          name: 'Your start',
          kind: 'start',
          number: null,
          position: null,
          arrival: '',
          departure: '',
          visitMinutes: 0,
          waitMinutes: 0,
          reasons: [],
        },
        {
          id: 'a',
          name: 'Imperial Castle',
          kind: 'place',
          number: 1,
          position: null,
          arrival: '',
          departure: '',
          visitMinutes: 60,
          waitMinutes: 0,
          reasons: [],
        },
        {
          id: 'b',
          name: 'Citadel Park',
          kind: 'place',
          number: 2,
          position: null,
          arrival: '',
          departure: '',
          visitMinutes: 90,
          waitMinutes: 0,
          reasons: [],
        },
      ],
    },
  ],
}

afterEach(() => {
  cleanup()
  useHover.getState().clear()
})

describe('AlternativeCard', () => {
  test('shows the route, its score, its places in order and its totals', () => {
    render(<AlternativeCard alternative={alternative} href="/x" onOpen={() => {}} />)
    expect(screen.getByRole('heading', { name: 'Route 2' })).toBeDefined()
    expect(screen.getByText('Score 82')).toBeDefined()
    const places = screen.getAllByRole('listitem').map((li) => li.textContent)
    expect(places).toEqual(['1Imperial Castle', '2Citadel Park'])
    expect(screen.queryByText('Your start')).toBeNull()
    const totals = screen.getAllByRole('definition').map((dd) => dd.textContent)
    expect(totals).toEqual(['2', '2h 30m', '40m', '25m'])
  })

  test('hovering lights it up on the map, leaving clears it', () => {
    render(<AlternativeCard alternative={alternative} href="/x" onOpen={() => {}} />)
    const card = screen.getByRole('link')
    fireEvent.mouseEnter(card)
    expect(useHover.getState()).toMatchObject({ ids: ['abc'], source: 'list' })
    fireEvent.mouseLeave(card)
    expect(useHover.getState().ids).toEqual([])
  })

  test('a plain click opens it in the app', () => {
    const onOpen = mock(() => {})
    render(<AlternativeCard alternative={alternative} href="/x" onOpen={onOpen} />)
    fireEvent.click(screen.getByRole('link'))
    expect(onOpen).toHaveBeenCalledWith('abc')
  })
})
