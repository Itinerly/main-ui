import { useEffect } from 'react'
import { Popup } from 'react-map-gl/maplibre'
import type { PoiSummary } from '@/api'
import { useMainMap } from '@/features/map'
import { PANEL_PX, useDesktop } from '@/shared/lib/layout'
import { OpenPlace } from './OpenPlace'
import { PlaceDots } from './PlaceDots'
import { useFitOnce } from './useFitOnce'

const NO_PINS: [] = []
/** Room for the header above the map's free part, and around a dot at its other edges. */
const TOP_PX = 96
const EDGE_PX = 24
/** Close enough to tell the dot from its neighbours. */
const CLOSE_ZOOM = 15

const POPUP_WIDTH_PX = 340
const POPUP_MAX_HEIGHT_PX = 520
/** From the place to the popup's tip. */
const POPUP_OFFSET_PX = 14
/** What a window's height must leave besides the popup: the header, its tip and the place itself. */
const POPUP_AROUND_PX = TOP_PX + 64

/**
 * The places as dots. On desktop the selected one opens in a popup above it; on a phone the sheet
 * has its details, as a popup would cover what the sheet leaves of the map. Either way the map moves
 * only as far as it must for them to be in sight.
 */
export function ExploreMap({
  all,
  shown,
  selected,
  timezone,
  coveredPx,
  onSelect,
}: {
  all: PoiSummary[]
  shown: PoiSummary[]
  selected: PoiSummary | undefined
  timezone: string
  coveredPx: number
  onSelect: (id: string | null) => void
}) {
  const map = useMainMap()
  const desktop = useDesktop()
  useFitOnce(all, NO_PINS)

  useEffect(() => {
    if (!map || !selected || !desktop) return
    const { clientWidth: width, clientHeight: height } = map.getContainer()
    const { x, y } = map.project([selected.location.lon, selected.location.lat])
    const popupHeight = Math.min(POPUP_MAX_HEIGHT_PX, height - POPUP_AROUND_PX)
    const side = POPUP_WIDTH_PX / 2 + EDGE_PX
    const within = (value: number, low: number, high: number) =>
      Math.min(Math.max(value, low), Math.max(low, high))
    const toX = within(x, PANEL_PX + side, width - side)
    const toY = within(y, TOP_PX + popupHeight + POPUP_OFFSET_PX + 10, height - EDGE_PX)
    if (toX !== x || toY !== y) map.panBy([x - toX, y - toY])
  }, [map, selected, desktop])

  useEffect(() => {
    if (!map || !selected || desktop) return
    const { clientWidth: width, clientHeight: height } = map.getContainer()
    const bottom = height - coveredPx
    const { lon, lat } = selected.location
    const { x, y } = map.project([lon, lat])
    if (x > EDGE_PX && x < width - EDGE_PX && y > TOP_PX && y < bottom - EDGE_PX) return
    map.easeTo({
      center: [lon, lat],
      zoom: Math.max(map.getZoom(), CLOSE_ZOOM),
      offset: [0, (TOP_PX + bottom - height) / 2],
    })
  }, [map, selected, coveredPx, desktop])

  return (
    <>
      <PlaceDots pois={shown} selectedId={selected?.id ?? null} onSelect={onSelect} />
      {selected && desktop && (
        <Popup
          key={selected.id}
          longitude={selected.location.lon}
          latitude={selected.location.lat}
          anchor="bottom"
          offset={POPUP_OFFSET_PX}
          maxWidth="none"
          className="place-popup"
          closeButton={false}
          // The dots' layer tells a tap beside them from one on another place.
          closeOnClick={false}
        >
          <div
            className="flex flex-col gap-3"
            style={{
              width: POPUP_WIDTH_PX - 24,
              maxHeight: `calc(min(${POPUP_MAX_HEIGHT_PX}px, 100dvh - ${POPUP_AROUND_PX}px) - 24px)`,
            }}
          >
            <OpenPlace
              poi={selected}
              timezone={timezone}
              onClose={() => onSelect(null)}
              scrollClassName="min-h-0"
              detailsClassName="rounded-none bg-transparent p-0"
            />
          </div>
        </Popup>
      )}
    </>
  )
}
