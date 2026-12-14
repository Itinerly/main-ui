import { useEffect, useMemo, useState } from 'react'
import { Marker, useMap } from 'react-map-gl/maplibre'
import { isInSight, type LngLat } from '@/features/map'
import { routeColor } from '@/shared/lib/colors'
import { useTheme } from '@/shared/lib/theme'
import { letterSpots, pickSpot } from './letterSpots'
import { onDay, type Plan, routeLetter } from './model'

interface RouteLettersProps {
  plan: Plan
  /** The only day that is drawn, or null for all of them. */
  day: number | null
  /** The route whose places are numbered on the map, which tells it apart already. */
  numberedId: string | null
}

/**
 * The letter of each route's card on its line, so that colour is not all that tells the lines
 * apart. Only to look at: a click goes through to the line.
 */
export function RouteLetters({ plan, day, numberedId }: RouteLettersProps) {
  const theme = useTheme()
  const { current: map } = useMap()
  const [positions, setPositions] = useState<Map<string, LngLat | null>>(new Map())

  const spots = useMemo(
    () =>
      letterSpots(
        new Map(
          plan.alternatives.map((alt) => [
            alt.id,
            onDay(alt, day)
              .days.flatMap(({ hops }) => hops)
              .flatMap(({ legs }) => legs.map((leg) => leg.path)),
          ]),
        ),
      ),
    [plan, day],
  )

  // Once the map rests, each letter goes where it can be seen now.
  useEffect(() => {
    if (!map) return
    const distancePx = (a: LngLat, b: LngLat) => {
      const [from, to] = [map.project(a), map.project(b)]
      return Math.hypot(to.x - from.x, to.y - from.y)
    }
    const place = () =>
      setPositions(
        new Map(
          [...spots].map(([id, ranked]) => [
            id,
            pickSpot(ranked, (position) => isInSight(map, position), distancePx),
          ]),
        ),
      )
    place()
    map.on('moveend', place)
    return () => {
      map.off('moveend', place)
    }
  }, [map, spots])

  return plan.alternatives.map(({ id, number }) => {
    const position = positions.get(id)
    if (!position || id === numberedId) return null
    return (
      <Marker
        key={id}
        longitude={position[0]}
        latitude={position[1]}
        style={{ pointerEvents: 'none', zIndex: 1 }}
      >
        <span
          aria-hidden
          className="grid size-6 place-items-center rounded-full border-2 border-panel text-xs font-bold text-on-color"
          style={{ background: routeColor(number - 1, theme) }}
        >
          {routeLetter({ number })}
        </span>
      </Marker>
    )
  })
}
