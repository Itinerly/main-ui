import { afterEach, expect, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import { SearchOutcomes } from './SearchOutcomes'

afterEach(cleanup)

test('says how each search was understood, and which one found nothing', () => {
  render(
    <SearchOutcomes
      areaName="Poznań"
      searches={[
        { text: 'street art', matched: true, expansion: { english: 'Murals', polish: 'Murale' } },
        { text: 'cat museum', matched: false, expansion: { english: 'Cats', polish: 'Koty' } },
      ]}
    />,
  )
  const [art, cats] = screen.getAllByRole('listitem').map((item) => item.textContent)
  expect(art).toContain('Understood as: Murals')
  expect(art).not.toContain('Nothing in')
  expect(cats).toContain('Nothing in Poznań matches, so it changed nothing.')
})

test('shows nothing without searches', () => {
  const { container } = render(<SearchOutcomes areaName="Poznań" searches={[]} />)
  expect(container.innerHTML).toBe('')
})
