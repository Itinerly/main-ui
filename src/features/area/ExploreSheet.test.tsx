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
        all={[listed, park]}
        shown={[listed, park]}
        timezone="Europe/Warsaw"
        failed={false}
        onRetry={() => {}}
        query=""
        onQuery={() => {}}
        categories={[]}
        onCategories={() => {}}
        selected={undefined}
        onSelect={() => {}}
        onNext={() => {}}
        {...props}
      />
    </QueryClientProvider>,
  )

describe('ExploreSheet', () => {
  afterEach(cleanup)

  test('a kind of place can be picked, and unpicked', () => {
    const onCategories = mock()
    show({ categories: ['museum'], onCategories })
    fireEvent.click(screen.getByRole('button', { name: 'park or garden · 1' }))
    expect(onCategories).toHaveBeenLastCalledWith(['museum', 'park_garden'])
    fireEvent.click(screen.getByRole('button', { name: 'museum · 1' }))
    expect(onCategories).toHaveBeenLastCalledWith([])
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
    const onNext = mock()
    show({ all: undefined, shown: [], failed: true, onRetry, onNext })
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Choose where to start' }))
    expect(onNext).toHaveBeenCalled()
  })
})
