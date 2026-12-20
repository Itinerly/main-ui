import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { act, cleanup, fireEvent, renderHook, screen } from '@testing-library/react'
import { makePoi, renderInCity } from '../../../test/fixtures'
import { ExplorePanel } from './ExplorePanel'
import { usePlaceSearch, useSearchedPois } from './placeSearch'

/** Best known first. */
const pois = ['Royal Castle', 'Old Zoo', 'New Zoo'].map((name) => makePoi(name))

beforeEach(() => {
  renderInCity(<ExplorePanel selectedId={null} onSelect={() => {}} />, pois)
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
