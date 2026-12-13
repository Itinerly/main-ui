import { afterEach, describe, expect, mock, test } from 'bun:test'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ItineraryDetail } from './ItineraryDetail'
import type { Alternative, Day, Stop } from './model'

const totals = {
  places: 1,
  visitMinutes: 90,
  travelMinutes: 10,
  walkingMinutes: 10,
  waitMinutes: 0,
  transfers: 0,
}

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

const route = (...days: Day[]): Alternative => ({ id: '1', number: 1, score: 20, totals, days })

function renderDetail(alternative: Alternative, day: number, onDayChange = () => {}) {
  render(
    <ItineraryDetail
      alternative={alternative}
      name="Most parks"
      letter="A"
      dates={['2026-12-11', '2026-12-12'].slice(0, alternative.days.length)}
      day={day}
      onDayChange={onDayChange}
      selectedStopId={null}
      onStopClick={() => {}}
      onReadOn={() => {}}
      timeZone="Europe/Warsaw"
      back={null}
    />,
  )
}

afterEach(cleanup)

describe('ItineraryDetail', () => {
  test('is titled with the name of the route', () => {
    renderDetail(route(day('Castle')), 0)
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Most parks')
  })

  test('one day shows only its own stops', () => {
    renderDetail(route(day('Castle'), day('Palm House')), 1)
    expect(screen.queryByText('Castle')).toBeNull()
    expect(screen.getByText('Palm House')).toBeDefined()
  })

  test('a place can be marked, as one that was asked for', () => {
    const marked = day('Castle')
    render(
      <ItineraryDetail
        alternative={route({ ...marked, stops: [...marked.stops, ...day('Palm House').stops] })}
        name="Most parks"
        letter="A"
        dates={['2026-12-11']}
        day={0}
        onDayChange={() => {}}
        selectedStopId={null}
        onStopClick={() => {}}
        onReadOn={() => {}}
        stopMark={({ id }) => id === 'Castle' && <span>Must visit</span>}
        timeZone="Europe/Warsaw"
        back={null}
      />,
    )
    expect(screen.getByRole('button', { name: /Castle/ }).textContent).toContain('Must visit')
    expect(screen.getByRole('button', { name: /Palm House/ }).textContent).not.toContain('Must')
  })

  test('picking a day asks for it', () => {
    const onDayChange = mock(() => {})
    renderDetail(route(day('Castle'), day('Palm House')), 0, onDayChange)
    fireEvent.click(screen.getByRole('button', { name: 'Sat 12 Dec' }))
    expect(onDayChange).toHaveBeenCalledWith(1)
  })

  test('there is no switching to all days at once', () => {
    renderDetail(route(day('Castle'), day('Palm House')), 0)
    expect(screen.queryByRole('button', { name: 'All days' })).toBeNull()
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Fri 11 Dec')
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
      hops: [{ fromId: 'start_0', toId: 'start_0', legs: [], minutes: 0, meters: 0 }],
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
