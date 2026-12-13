import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react'
import type { Area, Poi } from '@/api'
import { areasQuery } from '@/features/area'
import { ExplorePanel } from './ExplorePanel'
import { usePlaceSearch, useSearchedPois } from './placeSearch'

const area: Area = {
  slug: 'poznan',
  name: 'Poznań',
  country: 'Poland',
  timezone: 'Europe/Warsaw',
  center: { lat: 52.4, lon: 16.92 },
  bounds: { min_lon: 16.73, min_lat: 52.29, max_lon: 17.07, max_lat: 52.51 },
  features: { searches: false },
}

const poi = (id: string, sitelinks: number): Poi => ({
  id,
  categories: ['museum'],
  location: { lat: 52.4, lon: 16.9 },
  name_pl: null,
  name_en: id,
  description_en: null,
  description_pl: null,
  address: null,
  timezone: 'Europe/Warsaw',
  opening_hours: null,
  visit_duration: null,
  wikidata_id: null,
  google_maps_url: 'https://www.google.com/maps',
  statistics: {
    wikidata_sitelinks: sitelinks,
    pageviews_en_monthly_median: null,
    pageviews_pl_monthly_median: null,
    retrieved_on: '2026-12-01',
  },
  attributes: { free_entry: null, wheelchair: null, good_for_children: null },
})

const pois = [poi('New Zoo', 5), poi('Old Zoo', 10), poi('Royal Castle', 20)]

beforeEach(() => {
  const queryClient = new QueryClient()
  queryClient.setQueryData(areasQuery.queryKey, [area])
  queryClient.setQueryData(['pois', area.slug], pois)
  render(
    <QueryClientProvider client={queryClient}>
      <ExplorePanel selectedId={null} onSelect={() => {}} />
    </QueryClientProvider>,
  )
})
afterEach(() => {
  cleanup()
  usePlaceSearch.getState().setTyped('')
})

const search = (value: string) =>
  fireEvent.change(screen.getByLabelText('Search places'), { target: { value } })
const rows = () => screen.queryAllByRole('listitem').map((row) => row.textContent)

describe("Explore's search", () => {
  test('is empty at first, and every place is listed', () => {
    expect(rows()).toEqual(['1Royal CastleMuseum', '2Old ZooMuseum', '3New ZooMuseum'])
    expect(screen.getByText('3 places · by popularity')).toBeDefined()
  })

  test('lists only the places with that name, at their rank in the city', () => {
    search('zoo')
    expect(rows()).toEqual(['2Old ZooMuseum', '3New ZooMuseum'])
    expect(screen.getByText('2 of 3 places · by popularity')).toBeDefined()
    search(' ')
    expect(rows()).toHaveLength(3)
  })

  test('says when no place has the typed name', () => {
    search('colosseum')
    expect(rows()).toEqual([])
    expect(screen.getByRole('status').textContent).toBe('No place has that name.')
  })

  test("narrows the map's places down too", () => {
    const { result } = renderHook(() => useSearchedPois(pois))
    expect(result.current).toEqual(pois)
    act(() => search('castle'))
    expect(result.current.map((p) => p.id)).toEqual(['Royal Castle'])
  })
})
