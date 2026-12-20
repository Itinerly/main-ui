import { afterEach, expect, test } from 'bun:test'
import { cleanup, screen } from '@testing-library/react'
import { makePoi, renderInCity } from '../../../test/fixtures'
import { SearchOutcomes } from './SearchOutcomes'

afterEach(cleanup)

test('names the places each search matches best, and says which searches changed nothing', () => {
  renderInCity(
    <SearchOutcomes
      areaName="Poznań"
      searches={[
        { text: 'street art', status: 'matched', top_matches: ['Spider Man', 'Eryna mural'] },
        { text: 'cat museum', status: 'unmatched', top_matches: [] },
        { text: 'jazz', status: 'unavailable', top_matches: [] },
      ]}
    />,
    [makePoi('Eryna mural'), makePoi('Spider Man')],
  )
  const [art, cats, jazz] = screen.getAllByRole('listitem').map((item) => item.textContent)
  expect(art).toContain('Best matches: Spider Man · Eryna mural')
  expect(art).not.toContain('Nothing in')
  expect(cats).toContain('Nothing in Poznań matches, so it changed nothing.')
  expect(jazz).toContain('planned without it')
  expect(jazz).not.toContain('Best matches')
})
