import { afterAll, afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { createMemoryHistory, createRouter, RouterProvider } from '@tanstack/react-router'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { Area } from '@/api'
import { client } from '@/api/client'
import { areasQuery, useAreaStore } from '@/features/area'
import { type LastRoute, useLastRouteStore, usePlanner } from '@/features/planner'
import { Providers } from './Providers'
import { queryClient } from './queryClient'

// The map itself needs WebGL.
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
/** The backend serves only Poznań today. This stands in for the next one. */
const otherCity: Area = {
  ...area,
  slug: 'testowo',
  name: 'Testowo',
  center: { lat: 50, lon: 20 },
  bounds: { min_lon: 19.9, min_lat: 49.9, max_lon: 20.1, max_lat: 50.1 },
}

const totals = {
  places: 6,
  visitMinutes: 240,
  travelMinutes: 80,
  walkingMinutes: 50,
  waitMinutes: 10,
  transfers: 0,
}
const lastRoute: LastRoute = {
  search: {
    area: 'poznan',
    date: '2026-12-08',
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
  },
  plan: {
    alternatives: [
      {
        id: '2',
        number: 2,
        score: 0,
        totals,
        days: [{ stops: [], hops: [], notice: null, score: 0, totals }],
      },
    ],
    searches: [],
  },
  alt: '2',
  name: 'Most sights',
}

const realFetch = globalThis.fetch
// Every solver call. The client keeps the `fetch` it was made with, so it is watched itself.
const solve = spyOn(client, 'POST')
beforeEach(() => {
  solve.mockReset()
  solve.mockImplementation(() => new Promise(() => {}))
  globalThis.fetch = (() => new Promise(() => {})) as unknown as typeof fetch
  queryClient.setQueryData(areasQuery.queryKey, [area])
  queryClient.setQueryData(['pois', area.slug], [])
})
afterEach(() => {
  cleanup()
  queryClient.clear()
  useLastRouteStore.setState({ last: null })
  useAreaStore.setState({ slug: null })
  localStorage.clear()
  usePlanner.getState().startOver()
  globalThis.fetch = realFetch
})

async function openApp(path = '/') {
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  await act(async () => {
    render(
      <Providers>
        <RouterProvider router={router} />
      </Providers>,
    )
  })
  return router
}

const click = (name: string | RegExp) =>
  act(async () => {
    fireEvent.click(await screen.findByRole('button', { name }))
  })

afterAll(() => solve.mockRestore())

describe('the start page', () => {
  test('a first visit says how planning works, and leads to the city picker', async () => {
    const router = await openApp()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Your day in the city, planned',
    )
    expect(screen.getByText('Compare routes')).toBeDefined()
    expect(screen.queryByText('Your last route')).toBeNull()
    await click('Plan a trip')
    expect(router.state.location.pathname).toBe('/city')
  })

  test('the last route opens again without being solved again', async () => {
    useLastRouteStore.getState().remember(lastRoute)
    const router = await openApp()
    await click(/Poznań, Most sights.*Tue 8 Dec · 5h 30m · 6 places/)
    expect(router.state.location.pathname).toBe('/plan/results/2')
    expect(solve).not.toHaveBeenCalled()
  })

  test('a new trip does not start from the settings of the last one', async () => {
    useLastRouteStore.getState().remember(lastRoute)
    usePlanner.getState().updateDraft({ date: '2026-12-08' })
    await openApp()
    await click('Plan a new trip')
    expect(usePlanner.getState().draft.date).not.toBe('2026-12-08')
  })

  test('the last route is there on the next visit, unless it can no longer be read', async () => {
    useLastRouteStore.getState().remember(lastRoute)
    const saved = localStorage.getItem('itinerly-last-route') as string
    const nextVisit = async (stored: string) => {
      useLastRouteStore.setState({ last: null })
      localStorage.setItem('itinerly-last-route', stored)
      await useLastRouteStore.persist.rehydrate()
      return useLastRouteStore.getState().last
    }
    expect(await nextVisit(saved)).toEqual(lastRoute)
    expect(await nextVisit(saved.replace('"alt":"2"', '"alt":"9"'))).toBeNull()
    expect(await nextVisit(saved.replace('"version":2', '"version":1'))).toBeNull()
  })
})

describe('the city', () => {
  const serve = (...areas: Area[]) => queryClient.setQueryData(areasQuery.queryKey, areas)
  const resultsIn = (slug: string) => {
    const search = new URLSearchParams(
      Object.entries({ ...lastRoute.search, area: slug }).map(([key, value]) => [
        key,
        typeof value === 'string' ? value : JSON.stringify(value),
      ]),
    )
    return `/plan/results?${search}`
  }
  const cityInHeader = () => screen.getByRole('link', { name: /Change city/ })

  test('is picked from the ones the backend serves, then planned in', async () => {
    const router = await openApp('/city')
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'PoznańPoland',
    ])
    await click(/Poznań/)
    expect(router.state.location.pathname).toBe('/plan')
  })

  test('in the header leads back to the picker, and picking it again keeps the form', async () => {
    const router = await openApp('/plan')
    await act(async () => usePlanner.getState().updateDraft({ count: 5 }))
    await act(async () => {
      fireEvent.click(cityInHeader())
    })
    expect(router.state.location.pathname).toBe('/city')
    await click(/Poznań/)
    expect(usePlanner.getState().draft.count).toBe(5)
  })

  test('changes to another one with a clean form, and is remembered', async () => {
    serve(area, otherCity)
    await openApp('/city')
    act(() => usePlanner.getState().updateDraft({ places: { castle: 'must' } }))
    await click(/Testowo/)
    expect(cityInHeader().textContent).toBe('Testowo')
    expect(usePlanner.getState().draft.places ?? {}).toEqual({})
    useAreaStore.setState({ slug: null })
    localStorage.setItem(
      'itinerly-area',
      JSON.stringify({ state: { slug: 'testowo' }, version: 0 }),
    )
    await useAreaStore.persist.rehydrate()
    expect(useAreaStore.getState().slug).toBe('testowo')
  })

  test('of a plan link is the one it opens in', async () => {
    serve(area, otherCity)
    await openApp(resultsIn('testowo'))
    expect(cityInHeader().textContent).toBe('Testowo')
    expect(solve.mock.calls[0]?.[1]).toMatchObject({ body: { area: 'testowo' } })
  })

  test('that is not served is said to be, and nothing is planned', async () => {
    await openApp(resultsIn('testowo'))
    expect(screen.getByText('This city is not available')).toBeDefined()
    expect(solve).not.toHaveBeenCalled()
  })

  test('of the last route comes back with it', async () => {
    serve(area, otherCity)
    useLastRouteStore
      .getState()
      .remember({ ...lastRoute, search: { ...lastRoute.search, area: 'testowo' } })
    await openApp()
    await click(/Testowo, Most sights/)
    expect(cityInHeader().textContent).toBe('Testowo')
    expect(solve).not.toHaveBeenCalled()
  })
})
