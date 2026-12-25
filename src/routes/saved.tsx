import { createFileRoute, Navigate, useNavigate } from '@tanstack/react-router'
import { cityBySlug } from '@/features/city'
import { RouteMap, TimelineSheet, useSavedRoute } from '@/features/itinerary'
import { MapView } from '@/features/map'
import { useT } from '@/shared/i18n'
import { IconButton } from '@/shared/ui/button'

export const Route = createFileRoute('/saved')({ component: SavedPage })

const TIMELINE_TOP_PX = 236

/** The route saved on this device, shown without asking the backend. */
function SavedPage() {
  const t = useT()
  const navigate = useNavigate()
  const saved = useSavedRoute((s) => s.saved)
  const city = saved && cityBySlug(saved.citySlug)
  if (!saved || !city) return <Navigate to="/" replace />

  return (
    <div className="relative h-full">
      <div className="absolute inset-0">
        <MapView centre={city.centre}>
          <RouteMap
            routes={[saved.route]}
            selected={0}
            coveredPx={Math.max(0, window.innerHeight - TIMELINE_TOP_PX)}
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
        route={saved.route}
        name={saved.name}
        index={saved.index}
        timezone={saved.timezone}
        startName={saved.startName ?? t('common.start')}
        endName={saved.endName ?? t('common.end')}
        mustIds={[]}
        saved
        onSave={() => {}}
      />
    </div>
  )
}
