import { afterEach, expect, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import { SearchOutcomes } from './SearchOutcomes'

afterEach(cleanup)

test('says how each search was understood, and which ones changed nothing', () => {
  render(
    <SearchOutcomes
      areaName="Poznań"
      searches={[
        {
          text: 'street art',
          status: 'matched',
          expansion: { english: 'Murals', polish: 'Murale' },
        },
        { text: 'cat museum', status: 'unmatched', expansion: { english: 'Cats', polish: 'Koty' } },
        { text: 'jazz', status: 'unavailable', expansion: null },
      ]}
    />,
  )
  const [art, cats, jazz] = screen.getAllByRole('listitem').map((item) => item.textContent)
  expect(art).toContain('Understood as: Murals')
  expect(art).not.toContain('Nothing in')
  expect(cats).toContain('Nothing in Poznań matches, so it changed nothing.')
  expect(jazz).toContain('planned without it')
  expect(jazz).not.toContain('Understood as')
})
