import { useQueryClient } from '@tanstack/react-query'
import { createFileRoute, Navigate, useNavigate } from '@tanstack/react-router'
import { type ComponentProps, useMemo } from 'react'
import { z } from 'zod'
import type { Poi } from '@/api'
import { cityBySlug } from '@/features/city'
import {
  GeneratingMap,
  GeneratingSheet,
  RouteMap,
  RoutesSheet,
  routeNames,
  TimelineSheet,
  useSavedRoute,
} from '@/features/itinerary'
import { MapView } from '@/features/map'
import { usePois } from '@/features/places'
import {
  type Attempt,
  PlacesStep,
  PlanError,
  routesFor,
  useBuild,
  usePlan,
  usePlanner,
  useProgress,
  whyNoRoute,
} from '@/features/planner'
import { useT } from '@/shared/i18n'
import { useHeight } from '@/shared/lib/useHeight'
import { IconButton } from '@/shared/ui/button'

const searchSchema = z.object({
  /** Which route is picked, from 0. */
  route: z.number().int().min(0).catch(0).default(0),
  /** Whether its timeline is open. */
  open: z.boolean().catch(false).default(false),
})

export const Route = createFileRoute('/routes')({
  validateSearch: searchSchema,
  component: RoutesPage,
})

/** The timeline's sheet starts this far from the top, as in the design. */
const TIMELINE_TOP_PX = 236
/** One list for all renders while the places load, so that nothing redraws for a new one. */
const NO_POIS: Poi[] = []

/** Apart from the page, so that its clock redraws the sheet and not the map. */
function Building({
  attempt,
  ...rest
}: { attempt: Attempt | null } & Pick<
  ComponentProps<typeof GeneratingSheet>,
  'sheetRef' | 'onCancel'
>) {
  return <GeneratingSheet {...useProgress(attempt)} {...rest} />
}

function RoutesPage() {
  const t = useT()
  const search = Route.useSearch()
  const navigate = useNavigate({ from: '/routes' })
  const queryClient = useQueryClient()
  const { submitted, draft } = usePlanner()
  const city = cityBySlug(draft.citySlug)
  const { plan, attempt } = usePlan(submitted)
  const pois = usePois(city ?? ({ slug: '' } as never))
  const build = useBuild(city ?? ({ slug: '' } as never))
  const { saved, save } = useSavedRoute()
  const sheet = useHeight()

  const all = plan.data
  const routes = useMemo(
    () => (all && submitted ? routesFor(all, submitted) : []),
    [all, submitted],
  )
  const names = useMemo(() => routeNames(routes, pois ?? [], t), [routes, pois, t])

  // Nothing was asked: a refresh in a new tab, or an old link.
  if (!city || !submitted) return <Navigate to="/" replace />

  const back = () => navigate({ to: '/plan/places' })

  if (plan.isError) {
    return (
      <PlanError
        error={plan.error}
        onBack={back}
        onRetry={() => {
          queryClient.removeQueries({ queryKey: ['plan', submitted.request] })
          void plan.refetch()
        }}
      />
    )
  }

  if (plan.isSuccess && routes.length === 0) {
    return (
      <PlacesStep
        city={city}
        problem={whyNoRoute(all ?? [], submitted, pois ?? [])}
        onBuild={() => {
          if (build()) navigate({ search: { route: 0, open: false } })
        }}
      />
    )
  }

  const selected = Math.min(search.route, Math.max(0, routes.length - 1))
  const route = routes[selected]
  const open = search.open && route !== undefined
  const { start, end, interests, preferences } = submitted.request
  const from = start ?? { latitude: city.centre.lat, longitude: city.centre.lon }
  const to = end ?? from
  const covered = open ? Math.max(0, window.innerHeight - TIMELINE_TOP_PX) : sheet.height

  return (
    <div className="relative h-full">
      <div className="absolute inset-0">
        <MapView centre={city.centre}>
          {plan.isPending && (
            <GeneratingMap
              pois={pois ?? NO_POIS}
              categories={
                interests?.length ? interests : Object.keys(preferences?.categories ?? {})
              }
              start={[from.longitude, from.latitude]}
              end={[to.longitude, to.latitude]}
              coveredPx={sheet.height}
            />
          )}
          {routes.length > 0 && (
            <RouteMap
              routes={routes}
              selected={selected}
              coveredPx={covered}
              onSelect={(index) => navigate({ search: { route: index, open: false } })}
            />
          )}
        </MapView>
      </div>
      <IconButton
        icon="back"
        label={open ? t('routes.backToAll') : t('routes.backToPrefs')}
        className="absolute top-12 left-4 bg-bg shadow-float lg:top-4 lg:left-[436px]"
        onClick={() => (open ? navigate({ search: { route: selected, open: false } }) : back())}
      />
      {plan.isPending && <Building attempt={attempt} sheetRef={sheet.ref} onCancel={back} />}
      {route && !open && (
        <RoutesSheet
          sheetRef={sheet.ref}
          routes={routes}
          names={names}
          cityName={city.name}
          selected={selected}
          onSelect={(index) => navigate({ search: { route: index, open: false } })}
          onOpen={() => navigate({ search: { route: selected, open: true } })}
        />
      )}
      {route && open && (
        <TimelineSheet
          route={route}
          name={names[selected] ?? ''}
          index={selected}
          timezone={city.timezone}
          startName={submitted.startName || t('common.start')}
          endName={submitted.endName || t('common.end')}
          mustIds={submitted.must.map((p) => p.id)}
          saved={saved?.route === route}
          onSave={() =>
            save({
              citySlug: city.slug,
              cityName: city.name,
              timezone: city.timezone,
              name: names[selected] ?? '',
              index: selected,
              route,
              startName: submitted.startName,
              endName: submitted.endName,
            })
          }
        />
      )}
    </div>
  )
}
