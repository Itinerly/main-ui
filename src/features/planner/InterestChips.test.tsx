import { afterEach, describe, expect, test } from 'bun:test'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { InterestChips } from './InterestChips'
import type { Interests } from './search'

let latest: Interests = {}

function Harness({ initial = {} }: { initial?: Interests }) {
  const [value, setValue] = useState<Interests>(initial)
  latest = value
  return <InterestChips value={value} onChange={setValue} />
}

afterEach(cleanup)

describe('InterestChips', () => {
  test('every kind starts neutral, with no summary in the header', () => {
    render(<Harness />)
    expect(screen.queryByText(/Reset/)).toBeNull()
    expect(screen.getByRole('button', { name: 'Museum, neutral. Click to change.' })).toBeDefined()
    expect(screen.queryByRole('button', { name: /other/i })).toBeNull()
  })

  test('a click moves a kind from neutral to loved to avoided to never and back', () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: /^Museum, neutral/ }))
    expect(latest).toEqual({ museum: 'love' })
    fireEvent.click(screen.getByRole('button', { name: /^Museum, loved/ }))
    expect(latest).toEqual({ museum: 'hate' })
    fireEvent.click(screen.getByRole('button', { name: /^Museum, avoided/ }))
    expect(latest).toEqual({ museum: 'never' })
    fireEvent.click(screen.getByRole('button', { name: /^Museum, never visited/ }))
    expect(latest).toEqual({})
  })

  test('the header counts loved and avoided kinds, and Reset makes them all neutral', () => {
    render(<Harness initial={{ museum: 'love', beach: 'love', sports_venue: 'hate' }} />)
    fireEvent.click(screen.getByRole('button', { name: '2 loved · 1 avoided · Reset' }))
    expect(latest).toEqual({})
    expect(screen.queryByText(/Reset/)).toBeNull()
  })
})
