import { useArea } from '@/features/area'
import { planCoordinates, RouteLegend } from '@/features/itinerary'
import { fitToCoordinates, MapControls, MapView, useMainMap } from '@/features/map'
import { useDraft, usePlanner, usePlanQuery, usePlanSolving } from '@/features/planner'
import { cn } from '@/shared/lib/utils'
import { MapLayers, useMode } from './MapLayers'

/**
 * The route legend while routes are drawn, and the zoom and centre buttons. "Centre" brings
 * the start pin back into view on the form, frames the plan on the results pages, and the
 * whole area on Explore.
 */
function MapOverlays() {
  const mode = useMode()
  const area = useArea()
  const map = useMainMap()
  const start = useDraft()
  const active = usePlanner((s) => s.active)
  const { data: plan } = usePlanQuery(active?.search ?? null)

  const centre = () => {
    if (!map) return
    if (mode === 'form') {
      map.flyTo({
        center: [start.lon, start.lat],
        zoom: Math.max(map.getZoom(), 14),
        duration: 600,
      })
      return
    }
    const { bounds } = area
    fitToCoordinates(
      map,
      mode === 'results' && plan && active
        ? planCoordinates(plan, active.focusedId, active.dayIndex)
        : [
            [bounds.min_lon, bounds.min_lat],
            [bounds.max_lon, bounds.max_lat],
          ],
    )
  }

  return (
    <>
      {plan && mode !== 'form' && (
        <div className="absolute bottom-5 left-5 max-md:hidden">
          <RouteLegend />
        </div>
      )}
      <div className="absolute right-5 bottom-5 max-md:top-12 max-md:right-3 max-md:bottom-auto">
        <MapControls onCentre={centre} />
      </div>
    </>
  )
}

/**
 * The map in its frame, with what floats over it. While a plan solves the map itself dims
 * (only its canvas, so the start pin stays bright and pulses).
 */
export function MapPanel() {
  const solving = usePlanSolving()
  return (
    <div
      className={cn(
        'relative min-w-0 flex-1 overflow-hidden bg-panel md:rounded-panel md:border',
        '[&_canvas]:transition-[filter] [&_canvas]:duration-500',
        solving && '[&_canvas]:brightness-[0.6]',
      )}
    >
      <MapView>
        <MapLayers />
      </MapView>
      <MapOverlays />
    </div>
  )
}
