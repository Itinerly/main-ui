import { useNavigate, useSearch } from '@tanstack/react-router'
import { useMap } from 'react-map-gl/maplibre'
import { RouteLayers, useStopInView } from '@/features/itinerary'
import { flyToPlace } from '@/features/map'
import { PlaceActions, PointPicker, PointPins, useActivePlan } from '@/features/planner'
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
  return pois ? (
    <PoiLayer
      pois={searched}
      selectedId={poi ?? null}
      onSelect={(id) => navigate({ to: '/explore', search: id ? { poi: id } : {}, replace: true })}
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

/** The plan on the map. Only the Plan tab can change it: open routes, days and places. */
function PlanLayers({ planning }: { planning: boolean }) {
  const { active, state, plan } = useActivePlan()
  const navigate = useNavigate()
  const { current: map } = useMap()
  const viewStop = useStopInView((s) => s.view)
  const exploring = useExploring()
  const poi = useSearch({ strict: false, select: (s) => s.poi })
  if (!active) return null

  const { search, focusedId, day } = active
  // The open route's place, kept in its page's address. On Explore, ?poi= is ExploreLayer's.
  const placeId = exploring ? null : (poi ?? null)
  const openPlace = (id: string | null) =>
    navigate({
      to: '.',
      search: (prev) => ({ ...prev, poi: id ?? undefined }),
      replace: true,
    })
  const openDay = (next: number) => {
    viewStop(null)
    navigate({ to: '.', search: (prev) => ({ ...prev, day: next, poi: undefined }) })
  }
  // A pin can be several days' start or end: the open day stays if it is one of them.
  const openDayOfPin = (days: number[]) => {
    const [first] = days
    if (first !== undefined && !days.includes(day ?? 0)) openDay(first)
  }

  return (
    <>
      {plan && (
        <RouteLayers
          plan={plan}
          focusedId={focusedId}
          day={day}
          interactive={planning && focusedId === null}
          onSelect={(alt) =>
            navigate({
              to: '/plan/results/$alt',
              params: { alt },
              search: { ...search, day: day ?? undefined },
            })
          }
          selectedPlaceId={placeId}
          onPlaceOpen={
            planning
              ? (id, position) => {
                  if (map) flyToPlace(map, position)
                  openPlace(id)
                }
              : undefined
          }
          onDayClick={planning ? openDay : undefined}
          onEmptyClick={placeId ? () => openPlace(null) : undefined}
        />
      )}
      <PointPins
        search={search}
        day={focusedId ? null : day}
        pulsing={state?.status === 'solving'}
        onClick={planning && focusedId && search.days.length > 1 ? openDayOfPin : undefined}
      />
      {focusedId && placeId && <RoutePlaceCard id={placeId} onClose={() => openPlace(null)} />}
    </>
  )
}

/**
 * What the map shows. Both tabs have the same map, set by the Plan page you are on or last left:
 * - setting a plan up: the start and end pins;
 * - a plan's results: its routes, on the day picked or on all of them, an open one always whole,
 *   with fixed start and end pins (pulsing while it solves).
 *
 * The start page and Explore only look at it, and Explore adds every place on top, or the ones that
 * fit its search.
 */
export function MapLayers() {
  const path = useShownPath()
  const planning = path.startsWith('/plan')
  const phone = useIsPhone()
  const { active } = useActivePlan()
  return (
    <>
      {active ? (
        <PlanLayers planning={planning} />
      ) : (
        <PointPicker interactive={planning} tapToMove={phone && path === '/plan'} />
      )}
      {useExploring() && <ExploreLayer />}
    </>
  )
}
