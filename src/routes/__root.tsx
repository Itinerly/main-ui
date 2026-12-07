import type { QueryClient } from '@tanstack/react-query'
import {
  createRootRouteWithContext,
  type ErrorComponentProps,
  Link,
  Outlet,
  useRouter,
} from '@tanstack/react-router'
import { Loader2 } from 'lucide-react'
import { ApiError } from '@/api'
import { MapLayers } from '@/app/MapLayers'
import { TopBar } from '@/app/TopBar'
import { cityQuery } from '@/features/city'
import { MapView } from '@/features/map'
import { Button } from '@/shared/ui/button'
import { Notice } from '@/shared/ui/notice'

/**
 * The shell: top bar, then the page (a side panel, or an overlay) beside one map that is
 * never unmounted.
 */
function RootLayout() {
  return (
    <div className="flex h-full flex-col">
      <TopBar />
      <main className="relative flex min-h-0 flex-1">
        <Outlet />
        <div className="relative min-w-0 flex-1">
          <MapView>
            <MapLayers />
          </MapView>
        </div>
      </main>
    </div>
  )
}

function Loading() {
  return (
    <div className="grid h-full place-items-center text-muted-foreground" role="status">
      <Loader2 className="size-5 animate-spin" aria-label="Loading" />
    </div>
  )
}

/** Shown when the app cannot start, which in practice means the city did not load. */
function StartupError({ error }: ErrorComponentProps) {
  const router = useRouter()
  const api = error instanceof ApiError ? error : null
  return (
    <div className="grid h-full place-items-center p-4">
      <Notice
        tone="error"
        className="w-full max-w-sm"
        title={api?.title ?? 'Something went wrong'}
        action={
          <Button size="sm" onClick={() => router.invalidate()}>
            Try again
          </Button>
        }
      >
        <p>
          {api
            ? api.status === 0
              ? 'Check your connection and try again.'
              : api.detail
            : error instanceof Error && error.message}
        </p>
      </Notice>
    </div>
  )
}

function NotFound() {
  return (
    <div className="absolute left-4 top-4 z-10 w-80">
      <Notice
        tone="info"
        title="There is nothing at this address"
        action={
          <Link to="/plan" className="font-medium text-primary hover:underline">
            Plan a day
          </Link>
        }
      />
    </div>
  )
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Every page needs the city, so it is loaded before anything renders.
  loader: ({ context }) => context.queryClient.ensureQueryData(cityQuery),
  component: RootLayout,
  pendingComponent: Loading,
  errorComponent: StartupError,
  notFoundComponent: NotFound,
})
