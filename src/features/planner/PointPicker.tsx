import { Flag } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Marker, useMap } from 'react-map-gl/maplibre'
import { formatWeekday } from '@/shared/lib/time'
import { cn } from '@/shared/lib/utils'
import { type DayPoint, editDays, groupDays, movePoint, pointOf, tripDates } from './days'
import type { PlanSearch } from './search'
import { useDraft, useDraftDay, usePlanner } from './store'

interface Pin {
  point: DayPoint
  lat: number
  lon: number
  /** "Fri, Sun": whose point this is. Null when every day has it here. */
  label: string | null
  /** The shown days that have their point here. */
  days: number[]
}

/**
 * Where the trip's days start and end: one pin for each place, named by day when the days differ.
 * An end that is not set has no pin, as it is wherever the start is.
 */
function pinsOf(search: PlanSearch, isShown: (day: number) => boolean): Pin[] {
  const dates = tripDates(search)
  return (['start', 'end'] as const).flatMap((point) => {
    const everywhere = groupDays(search.days, point)
    return everywhere.flatMap(({ settings, days }) => {
      const position = pointOf(settings, point)
      const shown = days.filter(isShown)
      if (!position || shown.length === 0) return []
      const label = shown.map((i) => formatWeekday(dates[i] as string)).join(', ')
      const { lat, lon } = position
      return { point, lat, lon, label: everywhere.length > 1 ? label : null, days: shown }
    })
  })
}

/** The start is a light dot with a dark ring, the end a dark one with a flag, both in a soft halo. */
function PinDot({ point, label, pulsing = false }: Omit<Pin, 'days'> & { pulsing?: boolean }) {
  const name = point === 'start' ? 'Your start' : 'Your end'
  return (
    <span
      className="relative grid size-[60px] place-items-center"
      title={label ? `${name}, ${label}` : name}
    >
      <span
        className={cn(
          'absolute size-11 rounded-full bg-foreground/12',
          pulsing && 'animate-pin-pulse',
        )}
      />
      {point === 'start' ? (
        <span
          data-pin
          className="relative size-[22px] rounded-full border-4 border-panel bg-foreground shadow-[0_0_0_1.5px_color-mix(in_srgb,var(--foreground)_50%,transparent)]"
        />
      ) : (
        <span
          data-pin
          className="relative grid size-[26px] place-items-center rounded-full bg-panel text-foreground shadow-[0_0_0_1.5px_var(--foreground)]"
        >
          <Flag className="size-3.5 fill-current" strokeWidth={2} aria-hidden />
        </span>
      )}
      {label && (
        <span
          data-pin
          className="absolute top-[calc(50%+16px)] rounded-badge border border-edge bg-overlay px-2 py-0.5 text-xs font-medium whitespace-nowrap text-foreground"
        >
          {label}
        </span>
      )}
    </span>
  )
}

/** Pins that stay where they are. */
function FixedPins({
  pins,
  pulsing,
  faded,
  onClick,
}: {
  pins: Pin[]
  pulsing?: boolean
  faded?: boolean
  onClick?: (days: number[]) => void
}) {
  // As a button only its dot and label take clicks, not the halo, which can cover a place nearby.
  const Frame = onClick ? 'button' : 'span'
  return pins.map((pin) => (
    <Marker
      key={`${pin.point},${pin.lat},${pin.lon}`}
      longitude={pin.lon}
      latitude={pin.lat}
      anchor="center"
      style={{ pointerEvents: 'none' }}
    >
      <Frame
        type={onClick && 'button'}
        onClick={onClick && (() => onClick(pin.days))}
        className={cn(
          'block rounded-full focus-visible:outline-2 focus-visible:outline-ring',
          faded && 'opacity-50',
          onClick && '[&_[data-pin]]:pointer-events-auto [&_[data-pin]]:cursor-pointer',
        )}
      >
        <PinDot {...pin} pulsing={pulsing} />
      </Frame>
    </Marker>
  ))
}

/** Where a shown plan starts and ends, on one day or on every day (null). Render inside <MapView>. */
export function PointPins({
  search,
  day,
  pulsing,
  onClick,
}: {
  search: PlanSearch
  day: number | null
  pulsing: boolean
  /** A pin was clicked, which is where these days start or end. */
  onClick?: (days: number[]) => void
}) {
  return (
    <FixedPins
      pins={pinsOf(search, (i) => day === null || i === day)}
      pulsing={pulsing}
      onClick={onClick}
    />
  )
}

/**
 * The start and end pins while planning: drag one, or double-click the map to move the one last
 * picked or moved (a single click does nothing, so panning around never moves it by accident).
 * They are the points of the day the form is editing, or of every day; the other days' stay in
 * view, faded. The map keeps its grab cursor; a pin shows a pointer, and the closed hand while it
 * is dragged. Not interactive, the same pins only show where the points are. Render inside
 * <MapView>.
 *
 * On phones a single tap moves the point (`tapToMove`): the map is opened there only to pick one.
 */
export function PointPicker({
  interactive,
  tapToMove = false,
}: {
  interactive: boolean
  tapToMove?: boolean
}) {
  const { current: mapRef } = useMap()
  const draft = useDraft()
  const day = useDraftDay()
  const updateDraft = usePlanner((s) => s.updateDraft)
  const activePoint = usePlanner((s) => s.draftPoint)
  const selectPoint = usePlanner((s) => s.selectDraftPoint)
  const [dragging, setDragging] = useState(false)

  const { days } = draft
  const moveTo = useCallback(
    (point: DayPoint, { lat, lng }: { lat: number; lng: number }) => {
      const position = { lat: round(lat), lon: round(lng) }
      updateDraft({ days: editDays(days, day, movePoint(point, position)) })
      selectPoint(point)
    },
    [days, day, updateDraft, selectPoint],
  )

  useEffect(() => {
    const map = mapRef?.getMap()
    if (!map || !interactive) return
    // Double-click moves a point instead of zooming in, while the form is open.
    map.doubleClickZoom.disable()
    const onPick = (event: { lngLat: { lat: number; lng: number }; originalEvent: MouseEvent }) => {
      // A pin's own click reaches the map too.
      const target = event.originalEvent.target
      if (target instanceof Element && target.closest('.maplibregl-marker')) return
      moveTo(activePoint, event.lngLat)
    }
    const pick = tapToMove ? 'click' : 'dblclick'
    map.on(pick, onPick)
    return () => {
      map.off(pick, onPick)
      map.doubleClickZoom.enable()
    }
  }, [mapRef, interactive, tapToMove, moveTo, activePoint])

  // The hand stays closed even where the cursor runs ahead of the pin.
  useEffect(() => {
    if (!dragging) return
    document.body.style.cursor = 'grabbing'
    return () => {
      document.body.style.cursor = ''
    }
  }, [dragging])

  return (
    <>
      {day !== null && <FixedPins pins={pinsOf(draft, (i) => i !== day)} faded />}
      {pinsOf(draft, (i) => day === null || i === day).map((pin) => (
        <Marker
          key={`${pin.point},${pin.label}`}
          longitude={pin.lon}
          latitude={pin.lat}
          anchor="center"
          draggable={interactive}
          style={{ pointerEvents: interactive ? 'auto' : 'none' }}
          onDragStart={() => setDragging(true)}
          onDragEnd={(event) => {
            setDragging(false)
            moveTo(pin.point, event.lngLat)
          }}
        >
          <span className={cn('block', dragging ? 'cursor-grabbing' : 'cursor-pointer')}>
            <PinDot {...pin} />
          </span>
        </Marker>
      ))}
    </>
  )
}

/** Five decimals is about a metre, and keeps URLs short. */
function round(value: number): number {
  return Math.round(value * 1e5) / 1e5
}
