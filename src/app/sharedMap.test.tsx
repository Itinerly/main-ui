import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { createMemoryHistory, createRouter, RouterProvider } from '@tanstack/react-router'
import { act, cleanup, render } from '@testing-library/react'
import type { Area } from '@/api'
import { areasQuery } from '@/features/area'
import { type PlanSearch, usePlanner } from '@/features/planner'
import { Providers } from './Providers'
import { queryClient } from './queryClient'

// The map itself needs WebGL. What it draws is the planner store's `active` plan.
const MapPanel = () => null
mock.module('@/app/MapPanel', () => ({ MapPanel }))
const { routeTree } = await import('@/routeTree.gen')

const area: Area = {
  slug: 'poznan',
  name: 'Poznań',
  country: 'Poland',
  timezone: 'Europe/Warsaw',
  center: { lat: 52.4, lon: 16.92 },
  bounds: { min_lon: 16.73, min_lat: 52.29, max_lon: 17.07, max_lat: 52.51 },
  features: { searches: false },
}
const plan: PlanSearch = {
  area: 'poznan',
  date: '2027-01-05',
  days: [{ lat: 52.4, lon: 16.92, from: '10:00', to: '18:00' }],
  transit: true,
  interests: {},
  places: {},
  searches: [],
  wheelchair: false,
  preferFree: false,
  preferVariety: false,
  count: 3,
  method: 'heuristic',
  maxPois: 25,
}

const realFetch = globalThis.fetch
beforeEach(() => {
  // Nothing needs an answer: a plan is on the map from the moment it is asked for.
  globalThis.fetch = (() => new Promise(() => {})) as unknown as typeof fetch
  queryClient.setQueryData(areasQuery.queryKey, [area])
  queryClient.setQueryData(['pois', area.slug], [])
})
afterEach(() => {
  cleanup()
  queryClient.clear()
  usePlanner.getState().clearPlan()
  globalThis.fetch = realFetch
})

const onMap = () => usePlanner.getState().active

/** The app, opened on an open route's page. */
async function openRoute() {
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: ['/plan'] }),
  })
  await act(async () => {
    render(
      <Providers>
        <RouterProvider router={router} />
      </Providers>,
    )
  })
  const open = () =>
    act(() => router.navigate({ to: '/plan/results/$alt', params: { alt: 'r2' }, search: plan }))
  await open()
  return { router, open }
}

describe('Plan and Explore show the same map', () => {
  test('a route left open stays on it', async () => {
    const { router } = await openRoute()
    expect(onMap()).toEqual({ search: plan, focusedId: 'r2', day: 0 })
    await act(() => router.navigate({ to: '/explore' }))
    expect(onMap()).toEqual({ search: plan, focusedId: 'r2', day: 0 })
  })

  test.each(['/plan', '/plan/places'] as const)(
    'going back to %s takes the routes off it, on Explore too',
    async (to) => {
      const { router, open } = await openRoute()
      await act(() => router.navigate({ to }))
      expect(onMap()).toBeNull()
      await act(() => router.navigate({ to: '/explore' }))
      expect(onMap()).toBeNull()
      // Forward again: the same route is back, not the whole list.
      await open()
      expect(onMap()?.focusedId).toBe('r2')
    },
  )
})
