import type { QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'
import { DeadEnd } from '@/app/DeadEnd'
import { Screen } from '@/app/Screen'

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: () => (
    <Screen>
      <Outlet />
    </Screen>
  ),
  notFoundComponent: DeadEnd,
})
