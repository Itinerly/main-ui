import { afterEach, expect, test } from 'bun:test'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { act, cleanup, render } from '@testing-library/react'
import { useShownPath } from './shownPath'

afterEach(cleanup)

function Frame() {
  return (
    <>
      {useShownPath()} around <Outlet />
    </>
  )
}

test('what is around a page changes together with it', async () => {
  let load = () => {}
  const root = createRootRoute({ component: Frame, notFoundComponent: () => 'nothing' })
  const start = createRoute({ getParentRoute: () => root, path: '/', component: () => 'start' })
  const plan = createRoute({
    getParentRoute: () => root,
    path: '/plan/',
    loader: () =>
      new Promise<void>((done) => {
        load = done
      }),
    component: () => 'plan',
  })
  const router = createRouter({
    routeTree: root.addChildren([start, plan]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  const { container } = await act(async () => render(<RouterProvider router={router} />))
  expect(container.textContent).toBe('/ around start')

  await act(async () => void router.navigate({ to: '/plan' }))
  expect(router.state.location.pathname).toBe('/plan')
  expect(container.textContent).toBe('/ around start')
  await act(async () => load())
  expect(container.textContent).toBe('/plan around plan')

  await act(() => router.navigate({ to: '/missing' as string }))
  expect(container.textContent).toBe('/missing around nothing')
})
