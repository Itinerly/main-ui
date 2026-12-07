import { useNavigate, useRouterState, useSearch } from '@tanstack/react-router'
import { useCallback } from 'react'
import { RouteLayers } from '@/features/itinerary'
import { StartPicker, usePlanner, usePlanQuery } from '@/features/planner'
import { PoiLayer, usePois } from '@/features/pois'

type Mode = 'form' | 'results' | 'explore'

function useMode(): Mode {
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
 * What the map shows, decided by the current page:
 * - the active plan's routes on every page (interactive only on the results list);
 * - the start pin while filling in the form;
 * - every place while exploring.
 */
export function MapLayers() {
  const mode = useMode()
  const active = usePlanner((s) => s.active)
  const { data: plan } = usePlanQuery(active?.search ?? null)
  const navigate = useNavigate()

  const openAlternative = useCallback(
    (id: string) => {
      if (active) navigate({ to: '/plan/results/$alt', params: { alt: id }, search: active.search })
    },
    [active, navigate],
  )

  return (
    <>
      {plan && active && (
        <RouteLayers
          plan={plan}
          focusedId={active.focusedId}
          dayIndex={active.dayIndex}
          interactive={mode === 'results' && active.focusedId === null}
          fit={mode === 'results'}
          onSelect={openAlternative}
        />
      )}
      {mode === 'form' && <StartPicker />}
      {mode === 'explore' && <ExploreLayer />}
    </>
  )
}
