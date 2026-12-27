import { createFileRoute, Navigate, useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { type City, cityBySlug, pointName } from '@/features/city'
import {
  nameStops,
  RouteMap,
  type SavedRoute,
  TimelineSheet,
  useSavedRoute,
} from '@/features/itinerary'
import { MapView } from '@/features/map'
import { usePois } from '@/features/places'
import { useT } from '@/shared/i18n'
import { IconButton } from '@/shared/ui/button'

export const Route = createFileRoute('/saved')({ component: SavedPage })

const TIMELINE_TOP_PX = 236

function SavedPage() {
  const saved = useSavedRoute((s) => s.saved)
  const city = saved && cityBySlug(saved.citySlug)
  if (!saved || !city) return <Navigate to="/" replace />
  return <SavedTimeline saved={saved} city={city} />
}

/**
 * The route saved on this device, shown without waiting for the backend. What is known about its
 * places comes from the list the app keeps, when there is one.
 */
function SavedTimeline({ saved, city }: { saved: SavedRoute; city: City }) {
  const t = useT()
  const navigate = useNavigate()
  const pois = usePois(city)
  const route = useMemo(
    () => nameStops(saved.route, pois ?? [], t.lang),
    [saved.route, pois, t.lang],
  )
  const [openStop, setOpenStop] = useState<string | null>(null)

  return (
    <div className="relative h-full">
      <div className="absolute inset-0">
        <MapView centre={city.centre}>
          <RouteMap
            routes={[route]}
            selected={0}
            coveredPx={Math.max(0, window.innerHeight - TIMELINE_TOP_PX)}
            openStop={openStop}
            onStop={(id) => setOpenStop(id === openStop ? null : id)}
          />
        </MapView>
      </div>
      <IconButton
        icon="back"
        label={t('routes.backToStart')}
        className="absolute top-12 left-4 bg-bg shadow-float lg:top-4 lg:left-[436px]"
        onClick={() => navigate({ to: '/' })}
      />
      <TimelineSheet
        route={route}
        name={saved.name}
        index={saved.index}
        timezone={saved.timezone}
        startName={pointName(saved.startName ?? '', t.lang) || t('common.start')}
        endName={pointName(saved.endName ?? '', t.lang) || t('common.end')}
        must={[]}
        pois={pois ?? []}
        openStop={openStop}
        onStop={setOpenStop}
        saved
        onSave={() => {}}
      />
    </div>
  )
}
