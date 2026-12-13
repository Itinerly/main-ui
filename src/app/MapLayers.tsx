import { useNavigate, useSearch } from '@tanstack/react-router'
import { useCallback } from 'react'
import { useMap } from 'react-map-gl/maplibre'
import { RouteLayers, useStopInView } from '@/features/itinerary'
import { flyToPlace, type LngLat } from '@/features/map'
import {
  PlaceActions,
  PointPicker,
  PointPins,
  usePlanner,
  usePlanQuery,
  usePlanSolving,
} from '@/features/planner'
import { PoiLayer, PoiPopup, usePois, useSearchedPois } from '@/features/pois'
import { useIsPhone } from '@/shared/lib/media'
import { useShownPath } from './shownPath'

/** Whether the Explore tab is open, rather than Plan. */
export function useExploring(): boolean {
  return useShownPath().startsWith('/explore')
}

function ExploreLayer() {
  const poi = useSearch({ strict: false, select: (s) => s.poi })
  const { data: pois } = usePois()
  const searched = useSearchedPois(pois)
  const navigate = useNavigate()
  const select = useCallback(
    (id: string | null) =>
      navigate({ to: '/explore', search: id ? { poi: id } : {}, replace: true }),
    [navigate],
  )
  return pois ? (
    <PoiLayer
      pois={searched}
      selectedId={poi ?? null}
      onSelect={select}
      cardActions={(selected) => <PlaceActions poi={selected} />}
    />
  ) : null
}

/** The card of the open route's place picked in the sidebar or on the map (?poi=). */
function RoutePlaceCard({ id, onClose }: { id: string; onClose: () => void }) {
  const { data: pois } = usePois()
  const poi = pois?.find((p) => p.id === id)
  return poi ? <PoiPopup poi={poi} onClose={onClose} actions={<PlaceActions poi={poi} />} /> : null
}

/**
 * What the map shows. Both tabs have the same map, set by the Plan page you are on or last left:
 * - setting a plan up: the start and end pins;
 * - a plan's results: its routes, on the day picked or on all of them, an open one always whole,
 *   with fixed start and end pins (pulsing while it solves).
 *
 * The Plan tab can change it: drag pins, open routes, days and places. The start page and Explore only
 * look at it, and Explore adds every place on top, or the ones that fit its search.
 */
export function MapLayers() {
  const exploring = useExploring()
  const path = useShownPath()
  const planning = path.startsWith('/plan')
  const onForm = path === '/plan'
  const phone = useIsPhone()
  const active = usePlanner((s) => s.active)
  const { data: plan } = usePlanQuery(active?.search ?? null)
  const solving = usePlanSolving()
  const navigate = useNavigate()
  const { current: mapRef } = useMap()

  const openAlternative = useCallback(
    (id: string) => {
      if (!active) return
      navigate({
        to: '/plan/results/$alt',
        params: { alt: id },
        search: { ...active.search, day: active.day ?? undefined },
      })
    },
    [active, navigate],
  )

  // The open route's place, kept in its page's address. On Explore, ?poi= is ExploreLayer's.
  const poi = useSearch({ strict: false, select: (s) => s.poi })
  const placeId = exploring ? null : (poi ?? null)
  const focusedId = active?.focusedId ?? null
  const openDay = active?.day ?? 0
  const openPlace = useCallback(
    (id: string, position: LngLat) => {
      if (mapRef) flyToPlace(mapRef, position)
      navigate({ to: '.', search: (prev) => ({ ...prev, poi: id }), replace: true })
    },
    [mapRef, navigate],
  )
  const closePlace = useCallback(
    () => navigate({ to: '.', search: (prev) => ({ ...prev, poi: undefined }), replace: true }),
    [navigate],
  )
  const viewStop = useStopInView((s) => s.view)
  const changeDay = useCallback(
    (day: number) => {
      viewStop(null)
      navigate({ to: '.', search: (prev) => ({ ...prev, day, poi: undefined }) })
    },
    [viewStop, navigate],
  )
  // A pin can be several days' start or end: the open day stays if it is one of them.
  const openDayOfPin = (days: number[]) => {
    const [first] = days
    if (first !== undefined && !days.includes(openDay)) changeDay(first)
  }

  return (
    <>
      {!active && <PointPicker interactive={planning} tapToMove={phone && onForm} />}
      {active && plan && (
        <RouteLayers
          plan={plan}
          focusedId={focusedId}
          day={active.day}
          interactive={planning && focusedId === null}
          onSelect={openAlternative}
          selectedPlaceId={placeId}
          onPlaceOpen={planning ? openPlace : undefined}
          onDayClick={planning ? changeDay : undefined}
          onEmptyClick={placeId ? closePlace : undefined}
        />
      )}
      {active && (
        <PointPins
          search={active.search}
          day={focusedId ? null : active.day}
          pulsing={solving}
          onClick={
            planning && focusedId && active.search.days.length > 1 ? openDayOfPin : undefined
          }
        />
      )}
      {focusedId && placeId && <RoutePlaceCard id={placeId} onClose={closePlace} />}
      {exploring && <ExploreLayer />}
    </>
  )
}
