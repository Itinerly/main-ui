import { afterEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { makePoi, makeSummary } from '../../../test/fixtures'
import { poiQuery } from '../places'
import { ExploreSheet } from './ExploreSheet'

const castle = makePoi('castle', {
  name_en: 'Royal Castle',
  description_en: 'Seat of the first kings.',
  attributes: { free_entry: true, wheelchair: null, good_for_children: null },
})
const park = makeSummary('park', { name_en: 'Citadel Park', categories: ['park_garden'] })
const listed = makeSummary('castle', { name_en: 'Royal Castle' })
const client = new QueryClient()
client.setQueryData(poiQuery('castle').queryKey, castle)

const show = (props: Partial<ComponentProps<typeof ExploreSheet>> = {}) =>
  render(
    <QueryClientProvider client={client}>
      <ExploreSheet
        title="Poznań"
        all={[listed, park]}
        shown={[listed, park]}
        timezone="Europe/Warsaw"
        failed={false}
        onRetry={() => {}}
        query=""
        onQuery={() => {}}
        filter={{ top: false, categories: [] }}
        onFilter={() => {}}
        listOpen
        onList={() => {}}
        onBack={() => {}}
        selected={undefined}
        onSelect={() => {}}
        onRoutes={() => {}}
        {...props}
      />
    </QueryClientProvider>,
  )

describe('ExploreSheet', () => {
  afterEach(cleanup)

  test('a kind of place can be picked, and unpicked', () => {
    const onFilter = mock()
    show({ filter: { top: false, categories: ['museum'] }, onFilter })
    fireEvent.click(screen.getByRole('button', { name: 'park or garden' }))
    expect(onFilter).toHaveBeenLastCalledWith({
      top: false,
      categories: ['museum', 'park_garden'],
    })
    fireEvent.click(screen.getByRole('button', { name: 'museum' }))
    expect(onFilter).toHaveBeenLastCalledWith({ top: false, categories: [] })
  })

  test('the top picks are offered only where the city has any', () => {
    show()
    expect(screen.queryByRole('button', { name: 'Top picks' })).toBeNull()
    cleanup()
    show({ all: [{ ...listed, recommended: true }, park] })
    expect(screen.getByRole('button', { name: 'Top picks' })).toBeTruthy()
  })

  test('a place in the list opens', () => {
    const onSelect = mock()
    show({ onSelect })
    fireEvent.click(screen.getByText('Citadel Park'))
    expect(onSelect).toHaveBeenCalledWith('park')
  })

  test('an open place says what is known about it', () => {
    show({ selected: listed })
    expect(screen.getByText('Seat of the first kings.')).toBeTruthy()
    expect(screen.getByText('free entry')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Open in Google Maps' })).toBeTruthy()
  })

  test('says so when nothing matches', () => {
    show({ shown: [] })
    expect(screen.getByText(/No place matches/)).toBeTruthy()
  })

  test('places that did not load can be asked for again, and do not block planning', () => {
    const onRetry = mock()
    const onRoutes = mock()
    show({ all: undefined, shown: [], failed: true, onRetry, onRoutes })
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Routes' }))
    expect(onRoutes).toHaveBeenCalled()
  })
})
