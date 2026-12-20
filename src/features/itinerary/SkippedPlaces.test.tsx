import { expect, test } from 'bun:test'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { areasQuery } from '@/features/area'
import { area } from '../../../test/fixtures'
import { SkippedLine } from './SkippedPlaces'

test('says how many places were left out before their names have loaded', () => {
  const queryClient = new QueryClient()
  queryClient.setQueryData(areasQuery.queryKey, [area])
  // Never answers: the places are still on their way.
  const realFetch = globalThis.fetch
  globalThis.fetch = (() => new Promise(() => {})) as unknown as typeof fetch
  render(
    <QueryClientProvider client={queryClient}>
      <SkippedLine skipped={['zoo', 'castle']} />
    </QueryClientProvider>,
  )
  expect(screen.getByText('2 must-visit places left out')).toBeDefined()
  cleanup()
  globalThis.fetch = realFetch
})
