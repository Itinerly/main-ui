import { useNavigate, useRouterState, useSearch } from '@tanstack/react-router'
import { useCallback, useEffect } from 'react'
import { useMap } from 'react-map-gl/maplibre'
import { RouteLayers } from '@/features/itinerary'
import { flyToPlace, type LngLat } from '@/features/map'
import { StartPicker, StartPin, usePlanner, usePlanQuery, usePlanSolving } from '@/features/planner'
import { PoiLayer, PoiPopup, usePois } from '@/features/pois'

type Mode = 'form' | 'results' | 'explore'

/** Which kind of page is showing: the plan form, its results, or Explore. */
export function useMode(): Mode {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  if (pathname.startsWith('/explore')) return 'explore'
  if (pathname.startsWith('/plan/results')) return 'results'
  return 'form'
}

function ExploreLayer() {
  // Not strict: during the switch to or from /explore, the path can change a moment before
  // the route match does.
  const poi = useSearch({ strict: false, select: (s) => s.poi })
  const { data: pois } = usePois()
  const navigate = useNavigate()
  const select = useCallback(
    (id: string | null) =>
      navigate({ to: '/explore', search: id ? { poi: id } : {}, replace: true }),
    [navigate],
  )
  return pois ? <PoiLayer pois={pois} selectedId={poi ?? null} onSelect={select} /> : null
}

/**
 * The card of the open route's place picked in the sidebar or on the map (?poi=). Clicking
 * the map anywhere but a place closes it.
 */
function RoutePlaceCard({ id, onClose }: { id: string; onClose: () => void }) {
  const { data: pois } = usePois()
  const { current: mapRef } = useMap()
  const poi = pois?.find((p) => p.id === id)

  useEffect(() => {
    const map = mapRef?.getMap()
    if (!map) return
    const onClick = (event: { originalEvent: MouseEvent }) => {
      const target = event.originalEvent.target
      if (target instanceof Element && target.closest('.maplibregl-marker')) return
      onClose()
    }
    map.on('click', onClick)
    return () => {
      map.off('click', onClick)
    }
  }, [mapRef, onClose])

  return poi ? <PoiPopup poi={poi} onClose={onClose} /> : null
}

/**
 * What the map shows, decided by the current page:
 * - the active plan's routes on the results and on Explore (interactive only on the list),
 *   not on the form, where a new plan is being set up;
 * - on an open route, the card of the place picked in the sidebar or on the map;
 * - the start pin: draggable on the form, fixed (pulsing while it solves) on the results;
 * - every place while exploring.
 */
export function MapLayers() {
  const mode = useMode()
  const active = usePlanner((s) => s.active)
  const { data: plan } = usePlanQuery(active?.search ?? null)
  const solving = usePlanSolving()
  const navigate = useNavigate()
  const { current: mapRef } = useMap()

  const openAlternative = useCallback(
    (id: string) => {
      if (active) navigate({ to: '/plan/results/$alt', params: { alt: id }, search: active.search })
    },
    [active, navigate],
  )

  // The open route's place, kept in its page's address.
  const placeId = useSearch({ strict: false, select: (s) => s.poi })
  const focusedId = active?.focusedId ?? null
  const openPlace = useCallback(
    (id: string | null, position?: LngLat) => {
      if (!active?.focusedId) return
      if (mapRef && position) flyToPlace(mapRef, position)
      navigate({
        to: '/plan/results/$alt',
        params: { alt: active.focusedId },
        search: { ...active.search, day: active.dayIndex || undefined, poi: id ?? undefined },
        replace: true,
      })
    },
    [active, mapRef, navigate],
  )
  const closePlace = useCallback(() => openPlace(null), [openPlace])

  return (
    <>
      {plan && active && mode !== 'form' && (
        <RouteLayers
          plan={plan}
          focusedId={active.focusedId}
          dayIndex={active.dayIndex}
          interactive={mode === 'results' && active.focusedId === null}
          fit={mode === 'results'}
          markers={mode === 'results'}
          onSelect={openAlternative}
          selectedPlaceId={mode === 'results' ? (placeId ?? null) : null}
          onPlaceClick={mode === 'results' ? openPlace : undefined}
        />
      )}
      {mode === 'results' && focusedId && placeId && (
        <RoutePlaceCard id={placeId} onClose={closePlace} />
      )}
      {mode === 'form' && <StartPicker />}
      {mode === 'results' && active && (
        <StartPin lat={active.search.lat} lon={active.search.lon} pulsing={solving} />
      )}
      {mode === 'explore' && <ExploreLayer />}
    </>
  )
}
