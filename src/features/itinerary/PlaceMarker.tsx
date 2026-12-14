import { useState } from 'react'
import { Marker, useMap } from 'react-map-gl/maplibre'
import { hasRoomForNames, type LngLat } from '@/features/map'
import { cn } from '@/shared/lib/utils'

interface PlaceMarkerProps {
  position: LngLat
  /** Null for a dot. */
  number: number | null
  name: string
  color: string
  /** Show the name all the time, not only while lit or pointed at. */
  named?: boolean
  lit?: boolean
  /** Without it the marker only labels. */
  onClick?: () => void
}

/**
 * A place on the map: numbered, or only a dot on a day that is not open. Lit up, with its name,
 * while in view or open. A cursor over it only shows the name.
 */
export function PlaceMarker({
  position,
  number,
  name,
  color,
  named = false,
  lit = false,
  onClick,
}: PlaceMarkerProps) {
  const [pointedAt, setPointedAt] = useState(false)
  const { current: map } = useMap()
  const showsName = named || lit || pointedAt
  // A narrow map has no room left beside the route, so a name goes to the side that has more.
  const toTheLeft =
    showsName &&
    map &&
    !hasRoomForNames(map) &&
    map.project(position).x > map.getContainer().clientWidth / 2
  const content = (
    <>
      <span
        className={cn(
          'grid place-items-center rounded-full border-2 border-panel text-[13px] font-semibold text-on-color transition-transform',
          number === null ? 'size-3.5' : 'size-7',
          lit && 'scale-[1.2] shadow-[0_0_0_2px_var(--foreground)]',
        )}
        style={{ background: color }}
      >
        {number}
      </span>
      {/* Capped to the room fitToCoordinates leaves on the right, so long names never spill off the map. */}
      {showsName && (
        <span
          className={cn(
            toTheLeft ? 'right-[calc(100%+6px)]' : 'left-[calc(100%+6px)]',
            'absolute top-1/2 w-max max-w-44 -translate-y-1/2 truncate rounded-badge border bg-overlay px-2.5 py-[5px] text-[12.5px] font-medium text-foreground',
            lit ? 'border-foreground/40' : 'border-edge',
          )}
        >
          {name}
        </span>
      )}
    </>
  )
  return (
    <Marker
      longitude={position[0]}
      latitude={position[1]}
      style={{
        pointerEvents: onClick ? 'auto' : 'none',
        zIndex: lit || pointedAt ? 3 : number === null ? 1 : 2,
      }}
    >
      {onClick ? (
        <button
          type="button"
          aria-label={number === null ? name : `${number}. ${name}`}
          className="relative block cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-ring"
          onClick={() => {
            // The map flies off from under the cursor, which then never "leaves" the marker.
            setPointedAt(false)
            onClick()
          }}
          onPointerEnter={(event) => setPointedAt(event.pointerType === 'mouse')}
          onPointerLeave={() => setPointedAt(false)}
        >
          {content}
        </button>
      ) : (
        <span className="relative block">{content}</span>
      )}
    </Marker>
  )
}
