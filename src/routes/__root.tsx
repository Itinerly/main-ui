import type { QueryClient } from '@tanstack/react-query'
import {
  createRootRouteWithContext,
  type ErrorComponentProps,
  Link,
  Outlet,
  useRouter,
  useRouterState,
} from '@tanstack/react-router'
import { Loader2 } from 'lucide-react'
import { ApiError } from '@/api'
import { MapPanel } from '@/app/MapPanel'
import { SidePanel } from '@/app/SidePanel'
import { areaQuery } from '@/features/area'
import { Button } from '@/shared/ui/button'
import { Notice } from '@/shared/ui/notice'

/**
 * The shell: the sidebar (its header, then the page) beside one map that is never
 * unmounted. On phones the sidebar is a bottom sheet over the map.
 */
function RootLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  return (
    <main className="relative flex h-full bg-background md:gap-3 md:p-3">
      <SidePanel scrollKey={pathname}>
        <Outlet />
      </SidePanel>
      <MapPanel />
    </main>
  )
}

function Loading() {
  return (
    <div className="grid h-full place-items-center text-muted-foreground" role="status">
      <Loader2 className="size-5 animate-spin" aria-label="Loading" />
    </div>
  )
}

/** Shown when the app cannot start, which in practice means the area did not load. */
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
    <div className="px-[22px] pt-1.5">
      <Notice
        tone="info"
        title="There is nothing at this address"
        action={
          <Link to="/plan" className="font-medium text-link hover:text-foreground">
            Plan a day
          </Link>
        }
      />
    </div>
  )
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Every page needs the area, so it is loaded before anything renders.
  loader: ({ context }) => context.queryClient.ensureQueryData(areaQuery),
  component: RootLayout,
  pendingComponent: Loading,
  errorComponent: StartupError,
  notFoundComponent: NotFound,
})
