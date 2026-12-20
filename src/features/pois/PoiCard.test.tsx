import { afterEach, describe, expect, test } from 'bun:test'
import { cleanup, render, screen } from '@testing-library/react'
import { makePoi } from '../../../test/fixtures'
import { PoiCard } from './PoiCard'

afterEach(cleanup)

const ALL_WEEK = Object.fromEntries(
  ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((day) => [
    day,
    [{ start: '09:00:00', end: '18:00:00' }],
  ]),
)

function facts() {
  const terms = screen.getAllByRole('term').map((dt) => dt.textContent)
  const values = screen.getAllByRole('definition').map((dd) => dd.textContent)
  return Object.fromEntries(terms.map((term, i) => [term, values[i]]))
}

describe('PoiCard', () => {
  test('lists what is known about the place', () => {
    render(
      <PoiCard
        poi={makePoi('Porta Posnania', {
          categories: ['historical_site', 'museum'],
          address: 'Gdańska 2, Poznań',
          opening_hours: ALL_WEEK,
          visit_duration: { min_m: 40, avg_m: 60, max_m: 90 },
          attributes: { free_entry: false, wheelchair: 'yes', good_for_children: null },
        })}
        onClose={() => {}}
      />,
    )
    expect(screen.getByRole('heading', { name: 'Porta Posnania' })).toBeDefined()
    expect(screen.getByText('Historical site')).toBeDefined()
    expect(facts()).toEqual({
      'Hours today': 'Open · 09:00 – 18:00',
      'Typical visit': '60 min',
      Entry: 'Paid',
      Wheelchair: 'Accessible',
      Address: 'Gdańska 2, Poznań',
    })
    expect(screen.getByRole('link', { name: /Open in Google Maps/ })).toBeDefined()
  })

  test('says "Not listed" for anything unknown', () => {
    render(<PoiCard poi={makePoi('Bunker')} onClose={() => {}} />)
    expect(Object.values(facts())).toEqual(Array(5).fill('Not listed'))
  })
})
