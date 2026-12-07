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
  test('shows the option, its score, totals and places', () => {
    render(<AlternativeCard alternative={alternative} href="/x" onOpen={() => {}} />)
    expect(screen.getByText('Option 2')).toBeDefined()
    expect(screen.getByText('82 pts')).toBeDefined()
    expect(screen.getByText('2h 30m')).toBeDefined()
    expect(screen.getByText('Imperial Castle')).toBeDefined()
    expect(screen.queryByText('Your start')).toBeNull()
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
