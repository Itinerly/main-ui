import type { QueryClient } from '@tanstack/react-query'
import {
  createRootRouteWithContext,
  type ErrorComponentProps,
  Outlet,
  useRouter,
} from '@tanstack/react-router'
import { ApiError } from '@/api'
import { DeadEnd } from '@/app/DeadEnd'
import { MapPanel } from '@/app/MapPanel'
import { Shell } from '@/app/Shell'
import { SidePanel } from '@/app/SidePanel'
import { useShownPath } from '@/app/shownPath'
import { areasQuery, settleArea } from '@/features/area'
import { Button } from '@/shared/ui/button'
import { RouteLoader } from '@/shared/ui/route-art'
import { ErrorCard } from '@/shared/ui/status-card'

/** The steps before planning starts. They have the sidebar to themselves. */
const BARE_PAGES = ['/', '/city']

/**
 * The shell: the sidebar (its header, then the page) beside one map that is never
 * unmounted. On phones the sidebar is a sheet over the map.
 */
function RootLayout() {
  const pathname = useShownPath()
  return (
    <Shell>
      <SidePanel scrollKey={pathname} bare={BARE_PAGES.includes(pathname)}>
        <Outlet />
      </SidePanel>
      <MapPanel />
    </Shell>
  )
}

function Loading() {
  return (
    <div className="grid h-full place-items-center" role="status" aria-label="Loading">
      <RouteLoader />
    </div>
  )
}

/** Shown when the app cannot start, which in practice means the cities did not load. */
function StartupError({ error }: ErrorComponentProps) {
  const router = useRouter()
  const api = error instanceof ApiError ? error : null
  return (
    <div className="grid h-full place-items-center p-4">
      <ErrorCard
        className="w-full max-w-sm"
        title={api?.title ?? 'Something went wrong'}
        actions={<Button onClick={() => router.invalidate()}>Try again</Button>}
      >
        {api ? api.detail : error instanceof Error && error.message}
      </ErrorCard>
    </div>
  )
}

function NotFound() {
  return (
    <DeadEnd title="There is nothing at this address">The link may be old, or mistyped.</DeadEnd>
  )
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Every page needs the city, so the list is loaded before anything renders.
  loader: async ({ context }) => settleArea(await context.queryClient.ensureQueryData(areasQuery)),
  component: RootLayout,
  pendingComponent: Loading,
  errorComponent: StartupError,
  notFoundComponent: NotFound,
})
