import { createFileRoute, Link } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useKeepOffline } from '@/app/offline'
import { useArea } from '@/features/area'
import {
  ItineraryDetail,
  routeLetter,
  type Stop,
  stopKey,
  useRouteNames,
  useStopInView,
} from '@/features/itinerary'
import { centreOn, flyToPlace, STOP_ZOOM, useMainMap } from '@/features/map'
import {
  dayOfTrip,
  PlaceMark,
  planSettings,
  tripDates,
  useLastRouteStore,
  usePlacePicks,
  usePlanQuery,
} from '@/features/planner'
import { BackLabel, backButtonClass } from '@/shared/ui/back-button'
import { Notice } from '@/shared/ui/notice'

/** One route of a solved plan, a day at a time. */
function AlternativePage() {
  const { alt } = Route.useParams()
  const search = Route.useSearch({ select: planSettings })
  const { day: dayInUrl, poi = null } = Route.useSearch()
  const pickedDay = dayOfTrip(dayInUrl, search.days.length)
  const navigate = Route.useNavigate()
  const { data: plan } = usePlanQuery(search)
  const names = useRouteNames(plan?.alternatives)
  const { settings } = usePlacePicks()
  const map = useMainMap()
  const area = useArea()
  const viewStop = useStopInView((s) => s.view)

  const alternative = plan?.alternatives.find((a) => a.id === alt)
  const name = alternative && (names.get(alt) ?? `Route ${alternative.number}`)

  // The start page leads back here next time.
  const remember = useLastRouteStore((s) => s.remember)
  useEffect(() => {
    if (plan && name) remember({ search, plan, alt, name })
  }, [search, plan, alt, name, remember])
  useKeepOffline(alternative && plan, alt)

  const closeCard = () =>
    navigate({ search: (prev) => ({ ...prev, poi: undefined }), replace: true })
  // A click brings a stop into view, and one more opens it, so a double click does both. A place
  // opens its card on the map (?poi=, so it can be linked); start and end have none.
  const clickStop = (stop: Stop) => {
    if (!stop.position || !map) return
    const key = stopKey(stop)
    if (key !== (poi ?? useStopInView.getState().key)) {
      viewStop(key, 'click')
      if (poi) closeCard()
      return
    }
    viewStop(key, 'open')
    if (stop.kind === 'place') {
      flyToPlace(map, stop.position)
      navigate({ search: (prev) => ({ ...prev, poi: stop.id }), replace: true })
    } else {
      centreOn(map, stop.position, STOP_ZOOM)
    }
  }

  if (!plan) return null
  const back = (
    <Link
      to="/plan/results"
      search={{ ...search, day: pickedDay ?? undefined }}
      className={backButtonClass}
    >
      <BackLabel>All routes</BackLabel>
    </Link>
  )

  return (
    <div className="flex shrink-0 flex-col gap-3 px-4 pb-safe">
      {alternative && name ? (
        <ItineraryDetail
          alternative={alternative}
          name={name}
          letter={routeLetter(alternative)}
          dates={tripDates(search)}
          // One day is always open: the first until another is picked.
          day={pickedDay ?? 0}
          onDayChange={(next) => {
            viewStop(null)
            navigate({ search: (prev) => ({ ...prev, day: next, poi: undefined }) })
          }}
          selectedStopId={poi}
          onStopClick={clickStop}
          onReadOn={closeCard}
          stopMark={({ id }) => <PlaceMark pick={settings.places[id]} />}
          timeZone={area.timezone}
          back={back}
        />
      ) : (
        <>
          <div className="flex pt-1">{back}</div>
          <Notice tone="info" title="This route is not in the plan any more">
            The solver may have found different routes this time. Pick one from the list.
          </Notice>
        </>
      )}
    </div>
  )
}

export const Route = createFileRoute('/plan/results/$alt')({ component: AlternativePage })
