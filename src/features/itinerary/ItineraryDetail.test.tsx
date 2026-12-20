import { afterEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { makePoi, noTotals, renderInCity } from '../../../test/fixtures'
import { ItineraryDetail } from './ItineraryDetail'
import type { Alternative, Day, Stop } from './model'

const totals = { ...noTotals, places: 1, visitMinutes: 90, travelMinutes: 10, walkingMinutes: 10 }

const day = (name: string): Day => ({
  notice: null,
  hops: [],
  score: 10,
  totals,
  stops: [
    {
      id: name,
      name,
      kind: 'place',
      number: 1,
      position: [16.93, 52.4],
      arrival: '2026-12-11T10:00:00+01:00',
      departure: '2026-12-11T11:30:00+01:00',
      visitMinutes: 90,
      waitMinutes: 0,
    },
  ],
})

const route = (...days: Day[]): Alternative => ({
  id: '1',
  number: 1,
  score: 20,
  totals,
  days,
  skipped: [],
})

function renderDetail(
  alternative: Alternative,
  day: number,
  more: Partial<ComponentProps<typeof ItineraryDetail>> = {},
) {
  renderInCity(
    <ItineraryDetail
      alternative={alternative}
      name="Most parks"
      letter="A"
      dates={['2026-12-11', '2026-12-12'].slice(0, alternative.days.length)}
      day={day}
      onDayChange={() => {}}
      selectedStopId={null}
      onStopClick={() => {}}
      onReadOn={() => {}}
      timeZone="Europe/Warsaw"
      back={null}
      {...more}
    />,
    [makePoi('New Zoo')],
  )
}

afterEach(cleanup)

describe('ItineraryDetail', () => {
  test('one day shows only its own stops', () => {
    renderDetail(route(day('Castle'), day('Palm House')), 1)
    expect(screen.queryByText('Castle')).toBeNull()
    expect(screen.getByText('Palm House')).toBeDefined()
  })

  test('a place can be marked, as one that was asked for', () => {
    const castle = day('Castle')
    const both = { ...castle, stops: [...castle.stops, ...day('Palm House').stops] }
    renderDetail(route(both), 0, {
      stopMark: ({ id }) => id === 'Castle' && <span>Must visit</span>,
    })
    expect(screen.getByRole('button', { name: /Castle/ }).textContent).toContain('Must visit')
    expect(screen.getByRole('button', { name: /Palm House/ }).textContent).not.toContain('Must')
  })

  test('says which must-visit places did not fit, and what helps', () => {
    renderDetail({ ...route(day('Castle')), skipped: ['New Zoo'] }, 0)
    const notice = screen.getByRole('status').textContent
    expect(notice).toContain('1 must-visit place did not fit')
    expect(notice).toContain('New Zoo')
    expect(notice).toContain('Add time, or remove a must-visit place.')
  })

  test('picking a day asks for it', () => {
    const onDayChange = mock(() => {})
    renderDetail(route(day('Castle'), day('Palm House')), 0, { onDayChange })
    fireEvent.click(screen.getByRole('button', { name: 'Sat 12 Dec' }))
    expect(onDayChange).toHaveBeenCalledWith(1)
  })

  test('a day without places says so, not that its start has no route to its end', () => {
    const point = { id: 'start_0', number: null, visitMinutes: 0 }
    const [castle] = day('Castle').stops as [Stop]
    const empty: Day = {
      ...day('Castle'),
      totals: { ...totals, places: 0, visitMinutes: 0 },
      stops: [
        { ...castle, ...point, name: 'Your start', kind: 'start' },
        { ...castle, ...point, name: 'Your end', kind: 'end' },
      ],
      hops: [{ routed: false, legs: [], minutes: 0, meters: 0 }],
    }
    renderDetail(route(day('Castle'), empty), 1)
    expect(screen.getByText('No places fit this day')).toBeDefined()
    expect(screen.queryByText(/No route found/)).toBeNull()
  })

  test('a one-day plan has neither a switcher nor a date heading', () => {
    renderDetail(route(day('Castle')), 0)
    expect(screen.queryByRole('group', { name: 'Days' })).toBeNull()
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull()
  })
})
