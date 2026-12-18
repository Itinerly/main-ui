import { afterEach, expect, test } from 'bun:test'
import { cleanup, fireEvent } from '@testing-library/react'
import { makeRoute, renderInCity } from '../../../test/fixtures'
import { AlternativeList } from './AlternativeList'

afterEach(cleanup)

test('the best route is in view until the list is scrolled to another', () => {
  const { container } = renderInCity(
    <AlternativeList
      plan={{ alternatives: [makeRoute(1, 9), makeRoute(2, 2)], searches: [] }}
      names={new Map()}
      requested={2}
      dates={['2026-12-11']}
      day={null}
      hrefFor={(id) => `/${id}`}
      onOpen={() => {}}
      onEdit={() => {}}
    />,
  )
  const inView = () => container.querySelector('[aria-current]')?.getAttribute('href')
  expect(inView()).toBe('/1')

  // Nothing has a size here, so any scroll is past every card.
  const scrollTo = (top: number) => {
    container.scrollTop = top
    fireEvent.scroll(container)
  }
  scrollTo(100)
  expect(inView()).toBe('/2')
  scrollTo(0)
  expect(inView()).toBe('/1')
})
