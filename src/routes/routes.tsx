import { useQueryClient } from '@tanstack/react-query'
import { createFileRoute, Navigate, useNavigate } from '@tanstack/react-router'
import { type ComponentProps, useMemo, useState } from 'react'
import { z } from 'zod'
import type { PoiSummary } from '@/api'
import { cityBySlug, pointName } from '@/features/city'
import {
  GeneratingMap,
  GeneratingSheet,
  nameStops,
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
  TripSummary,
  useBuild,
  usePlan,
  usePlanner,
  useProgress,
  whyNoRoute,
} from '@/features/planner'
import { env } from '@/shared/config/env'
import { useT } from '@/shared/i18n'
import { useHeight } from '@/shared/lib/useHeight'
import { IconButton } from '@/shared/ui/button'
import { Segmented } from '@/shared/ui/segmented'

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
const NO_POIS: PoiSummary[] = []

/** On its own, so that the clock redraws this sheet only. */
function Generating({
  attempt,
  ...sheet
}: Omit<ComponentProps<typeof GeneratingSheet>, 'progress'> & { attempt: Attempt | null }) {
  return <GeneratingSheet progress={useProgress(attempt)} {...sheet} />
}

function RoutesPage() {
  const t = useT()
  const search = Route.useSearch()
  const navigate = useNavigate({ from: '/routes' })
  const queryClient = useQueryClient()
  const { submitted, draft } = usePlanner()
  const city = cityBySlug(draft.citySlug)
  const { plan, attempt, unasked } = usePlan(submitted)
  const [openStop, setOpenStop] = useState<string | null>(null)
  const pois = usePois(city ?? ({ slug: '' } as never))
  const build = useBuild(city ?? ({ slug: '' } as never))
  const { saved, save } = useSavedRoute()
  const sheet = useHeight()

  const all = plan.data
  const routes = useMemo(
    () => (all && submitted ? routesFor(all, submitted) : []),
    [all, submitted],
  )
  // For showing only: what is saved, and compared with it, is the route as it came.
  const shown = useMemo(
    () => routes.map((r) => nameStops(r, pois ?? NO_POIS, t.lang)),
    [routes, pois, t.lang],
  )
  const names = useMemo(() => routeNames(routes, pois ?? [], t), [routes, pois, t])

  // Nothing was asked: a refresh in a new tab, or an old link.
  if (!city || !submitted) return <Navigate to="/" replace />
  // A reload while solving: the settings are still there, and the button.
  if (unasked) return <Navigate to="/plan" replace />

  const select = (index: number) => {
    setOpenStop(null)
    navigate({ search: { route: index, open: false } })
  }
  const back = () => navigate({ to: env.personalization ? '/plan/places' : '/plan/explore' })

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
              routes={shown}
              selected={selected}
              alone={open}
              coveredPx={covered}
              onSelect={select}
              openStop={openStop}
              onStop={(id) => setOpenStop(id === openStop ? null : id)}
            />
          )}
        </MapView>
      </div>
      <IconButton
        icon="back"
        label={open ? t('routes.backToAll') : t('routes.backToPlaces')}
        className="absolute top-12 left-4 bg-bg shadow-float lg:top-4 lg:left-[436px]"
        onClick={() => {
          if (!open) return back()
          // A stop opened in the timeline would otherwise take the routes' place on a phone.
          setOpenStop(null)
          navigate({ search: { route: selected, open: false } })
        }}
      />
      {plan.isPending && <Generating attempt={attempt} sheetRef={sheet.ref} onCancel={back} />}
      {route && !open && (
        <RoutesSheet
          sheetRef={sheet.ref}
          routes={shown}
          names={names}
          cityName={city.name}
          selected={selected}
          onSelect={select}
          pois={pois ?? NO_POIS}
          must={submitted.must}
          timezone={city.timezone}
          openStop={openStop}
          onStop={setOpenStop}
          onOpen={() => navigate({ search: { route: selected, open: true } })}
          header={
            <>
              <Segmented<'places' | 'routes'>
                label={t('explore.tabs')}
                value="routes"
                options={[
                  { value: 'places', label: t('explore.tab.places') },
                  { value: 'routes', label: t('explore.tab.routes') },
                ]}
                onChange={(tab) => tab === 'places' && navigate({ to: '/plan/explore' })}
              />
              <TripSummary submitted={submitted} city={city} />
            </>
          }
        />
      )}
      {route && open && (
        <TimelineSheet
          route={shown[selected] ?? route}
          name={names[selected] ?? ''}
          index={selected}
          timezone={city.timezone}
          startName={pointName(submitted.startName, t.lang) || t('common.start')}
          endName={pointName(submitted.endName, t.lang) || t('common.end')}
          must={submitted.must}
          pois={pois ?? NO_POIS}
          openStop={openStop}
          onStop={setOpenStop}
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
