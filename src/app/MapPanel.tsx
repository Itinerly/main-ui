import { useSearch } from '@tanstack/react-router'
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { useArea } from '@/features/area'
import {
  planCoordinates,
  RouteLegend,
  useRouteInView,
  useStopInView,
  viewedRoute,
} from '@/features/itinerary'
import {
  centreOn,
  fitToCoordinates,
  MapControls,
  MapView,
  setMapCovered,
  useMainMap,
} from '@/features/map'
import { useDraft, useDraftDay, usePlanner, usePlanQuery, usePlanSolving } from '@/features/planner'
import { useIsPhone, useWindowHeightPx } from '@/shared/lib/media'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { MapLayers, useExploring } from './MapLayers'
import { snapHeightPx, useSheet, useSheetStore } from './sheet'
import { useShownPath } from './shownPath'

/**
 * "Centre" brings the start and end pins back into view while setting a plan up or solving it,
 * frames the plan or the route in view on its results, and the whole area on Explore.
 */
function useCentre(): () => void {
  const exploring = useExploring()
  const { bounds } = useArea()
  const map = useMainMap()
  const { days } = useDraft()
  const draftDay = useDraftDay()
  const active = usePlanner((s) => s.active)
  const { data: plan } = usePlanQuery(active?.search ?? null)

  return () => {
    if (!map) return
    if (!exploring && active && plan && plan.alternatives.length > 0) {
      const { focusedId, day } = active
      const routeId = focusedId ?? viewedRoute(useRouteInView.getState(), plan)
      fitToCoordinates(map, planCoordinates(plan, routeId, focusedId ? null : day))
      return
    }
    if (!exploring) {
      const all = active ? active.search.days : days
      const day = active ? active.day : draftDay
      const points = (day === null ? all : all.slice(day, day + 1)).flatMap((d) =>
        d.end ? [d, d.end] : [d],
      )
      const [first] = points
      if (!first) return
      if (points.every((s) => s.lat === first.lat && s.lon === first.lon)) {
        centreOn(map, [first.lon, first.lat], 14)
      } else {
        fitToCoordinates(
          map,
          points.map((s) => [s.lon, s.lat]),
        )
      }
      return
    }
    fitToCoordinates(map, [
      [bounds.min_lon, bounds.min_lat],
      [bounds.max_lon, bounds.max_lat],
    ])
  }
}

/**
 * Keeps what the map shows in the middle of the part above the phone's sheet. The map stays still
 * while the sheet is dragged, so that a drag moves one thing only. Once the sheet rests, the map is
 * framed again for its new room, unless the user has moved it or is at a stop of the open route:
 * then it only stays centred on what they were looking at.
 */
function useFollowSheet(centre: () => void) {
  const phone = useIsPhone()
  const screenPx = useWindowHeightPx()
  const { page, snap } = useSheet()
  const dragging = useSheetStore((s) => s.dragPx !== null)
  const map = useMainMap()
  const active = usePlanner((s) => s.active)
  const placeOpen = useSearch({ strict: false, select: (s) => s.poi !== undefined })

  // A full sheet hides the map, which waits behind it as it will look once it is pulled down.
  const mostPx = phone ? snapHeightPx('half', page, screenPx) : 0
  const coveredPx = phone && snap === 'peek' ? snapHeightPx('peek', page, screenPx) : mostPx
  const followed = useRef(coveredPx)
  const movedByUser = useRef(false)

  // Before any layer's effect, as they frame what they draw by it.
  useLayoutEffect(() => setMapCovered(coveredPx), [coveredPx])

  // biome-ignore lint/correctness/useExhaustiveDependencies: another plan is framed afresh
  useEffect(() => {
    movedByUser.current = false
  }, [active])
  useEffect(() => {
    if (!map) return
    const onMove = (event: { originalEvent?: unknown }) => {
      if (event.originalEvent) movedByUser.current = true
    }
    map.on('movestart', onMove)
    return () => {
      map.off('movestart', onMove)
    }
  }, [map])

  const latestCentre = useRef(centre)
  useEffect(() => {
    latestCentre.current = centre
  })
  useEffect(() => {
    if (!map || dragging || followed.current === coveredPx) return
    const risenPx = coveredPx - followed.current
    followed.current = coveredPx
    // Already on its way somewhere, by the new height; or a place's card covers the sheet.
    if (map.isMoving() || placeOpen) return
    if (movedByUser.current || useStopInView.getState().key)
      map.panBy([0, risenPx / 2], { duration: 300 })
    else latestCentre.current()
  }, [map, dragging, coveredPx, placeOpen])

  // The pins of the plan being solved are all there is to see: not behind the sheet.
  const solving = usePlanSolving()
  useEffect(() => {
    if (map && phone && solving) latestCentre.current()
  }, [map, phone, solving])

  return useCallback(() => {
    movedByUser.current = false
    latestCentre.current()
  }, [])
}

/** On phones, while the start or end is picked on the map: how, and the way back to the form. */
function PickHint() {
  const phone = useIsPhone()
  const onForm = useShownPath() === '/plan'
  const point = usePlanner((s) => s.draftPoint)
  const { snap, moveTo } = useSheet()
  if (!phone || !onForm || snap === 'full') return null
  return (
    <div className="absolute top-3 right-[68px] left-3 flex h-11 items-center justify-between gap-2 rounded-full border border-edge bg-overlay pr-1 pl-4">
      <p role="status" className="truncate text-[13px] text-overlay-foreground">
        Tap where you {point === 'start' ? 'start' : 'finish'}
      </p>
      <Button size="sm" className="rounded-full" onClick={() => moveTo('full')}>
        Done
      </Button>
    </div>
  )
}

/** The route legend while routes are drawn, and the zoom and centre buttons. */
function MapOverlays() {
  const active = usePlanner((s) => s.active)
  const { data: plan } = usePlanQuery(active?.search ?? null)
  const centre = useFollowSheet(useCentre())
  return (
    <>
      {plan && plan.alternatives.length > 0 && (
        <div className="absolute bottom-5 left-5 hidden md:@min-[480px]:block">
          <RouteLegend />
        </div>
      )}
      <div className="absolute right-5 bottom-5 max-md:top-3 max-md:right-3 max-md:bottom-auto">
        <MapControls onCentre={centre} />
      </div>
      <PickHint />
    </>
  )
}

/**
 * The map in its frame, with what floats over it. While a plan solves the map itself dims
 * (only its canvas, so the start and end pins stay bright and pulse).
 */
export function MapPanel() {
  const solving = usePlanSolving()
  return (
    <div
      className={cn(
        '@container relative min-w-0 flex-1 overflow-hidden bg-panel md:rounded-panel md:border',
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
