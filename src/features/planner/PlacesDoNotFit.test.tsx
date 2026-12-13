import { afterEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { ApiError, type Area, type Poi } from '@/api'
import { areasQuery } from '@/features/area'
import { PlacesDoNotFit, placesMisfit } from './PlacesDoNotFit'
import { defaultSearch, type PlanSearch } from './search'

const area: Area = {
  slug: 'poznan',
  name: 'Poznań',
  country: 'Poland',
  timezone: 'Europe/Warsaw',
  center: { lat: 52.4, lon: 16.92 },
  bounds: { min_lon: 16.73, min_lat: 52.29, max_lon: 17.07, max_lat: 52.51 },
  features: { searches: false },
}

const poi = (id: string, minutes: number, opening_hours: Poi['opening_hours'] = null): Poi => ({
  id,
  categories: ['museum'],
  location: { lat: 52.4, lon: 16.9 },
  name_pl: null,
  name_en: id,
  description_en: null,
  description_pl: null,
  address: null,
  timezone: 'Europe/Warsaw',
  opening_hours,
  visit_duration: { min_m: minutes, avg_m: minutes, max_m: minutes },
  wikidata_id: null,
  google_maps_url: 'https://www.google.com/maps',
  statistics: null,
  attributes: { free_entry: null, wheelchair: null, good_for_children: null },
})

const castle = poi('Royal Castle', 90)
const museum = poi('National Museum', 150, { sunday: [{ start: '10:00', end: '17:00' }] })

/** A Friday from 10:00 to 13:00 with both places. */
const search: PlanSearch = {
  ...defaultSearch(area),
  date: '2026-12-11',
  days: [{ lat: 52.4, lon: 16.92, from: '10:00', to: '13:00' }],
  places: { [castle.id]: 'must', [museum.id]: 'must' },
}

function show(misfit: 'time' | 'unreachable', over: Partial<PlanSearch> = {}) {
  const onReplan = mock((_: PlanSearch) => {})
  const queryClient = new QueryClient()
  queryClient.setQueryData(areasQuery.queryKey, [area])
  queryClient.setQueryData(['pois', area.slug], [castle, museum])
  render(
    <QueryClientProvider client={queryClient}>
      <PlacesDoNotFit
        search={{ ...search, ...over }}
        misfit={misfit}
        onBack={() => {}}
        onReplan={onReplan}
      />
    </QueryClientProvider>,
  )
  return onReplan
}

const button = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement
const click = (name: string) => fireEvent.click(button(name))
const alert = () => screen.getByRole('alert').textContent

afterEach(cleanup)

describe('PlacesDoNotFit', () => {
  test('says how long the places take and how much time there is', () => {
    show('time')
    expect(alert()).toContain('These places do not fit')
    expect(alert()).toContain('Your 2 must-visit places take about 4h')
    expect(alert()).toContain('You have 3h.')
  })

  test('points out a place that is closed on the day', () => {
    show('unreachable')
    expect(alert()).toContain('At least one of them is closed, or too far away')
    expect(screen.getAllByText('Closed that day')).toHaveLength(1)
  })

  test('plans again with a longer day and without the removed place, once something changed', () => {
    const onReplan = show('time')
    expect(button('Plan again').disabled).toBe(true)
    click('More hours')
    click('Remove National Museum')
    click('Plan again')
    expect(onReplan.mock.calls[0]?.[0]).toEqual({
      ...search,
      days: [{ lat: 52.4, lon: 16.92, from: '10:00', to: '14:00' }],
      places: { [castle.id]: 'must' },
    })
  })

  test('a day cannot be made to end past midnight, or before it starts', () => {
    show('time', { days: [{ lat: 52.4, lon: 16.92, from: '22:30', to: '23:15' }] })
    expect(button('More hours').disabled).toBe(true)
    expect(button('Fewer hours').disabled).toBe(true)
  })
})

describe('placesMisfit', () => {
  const none = { data: { alternatives: [], searches: [] }, error: null }
  const refused = (init: Partial<ConstructorParameters<typeof ApiError>[0]>) => ({
    data: undefined,
    error: new ApiError({ status: 422, title: 'Not valid', ...init }),
  })

  test('is found in both ways the backend says it', () => {
    expect(placesMisfit(search, none)).toBe('time')
    expect(placesMisfit(search, refused({}))).toBe('unreachable')
  })

  test('other failures are not blamed on the places', () => {
    expect(placesMisfit({ ...search, places: {} }, none)).toBeNull()
    expect(placesMisfit(search, refused({ status: 502 }))).toBeNull()
    expect(placesMisfit(search, refused({ fieldErrors: { count: 'Too many' } }))).toBeNull()
  })
})
