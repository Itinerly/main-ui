import { useEffect } from 'react'
import type { PoiSummary } from '@/api'
import { useMainMap } from '@/features/map'
import { PANEL_PX, useDesktop } from '@/shared/lib/layout'
import { PlaceDots } from './PlaceDots'
import { useFitOnce } from './useFitOnce'

const NO_PINS: [] = []
/** Room for the header above the map's free part, and around a dot at its other edges. */
const TOP_PX = 96
const EDGE_PX = 24
/** Close enough to tell the dot from its neighbours. */
const CLOSE_ZOOM = 15

/**
 * The places as dots. The selected one opens in the panel on desktop, and the map moves to it if
 * it is not in sight; on a phone the place takes the whole screen.
 */
export function ExploreMap({
  all,
  shown,
  selected,
  onSelect,
}: {
  all: PoiSummary[]
  shown: PoiSummary[]
  selected: PoiSummary | undefined
  onSelect: (id: string | null) => void
}) {
  const map = useMainMap()
  const desktop = useDesktop()
  useFitOnce(all, NO_PINS)

  useEffect(() => {
    if (!map || !selected) return
    const { clientWidth: width, clientHeight: height } = map.getContainer()
    const { lon, lat } = selected.location
    const { x, y } = map.project([lon, lat])
    const left = desktop ? PANEL_PX : 0
    if (x > left + EDGE_PX && x < width - EDGE_PX && y > TOP_PX && y < height - EDGE_PX) return
    map.easeTo({
      center: [lon, lat],
      zoom: Math.max(map.getZoom(), CLOSE_ZOOM),
      offset: [left / 2, 0],
    })
  }, [map, selected, desktop])

  return <PlaceDots pois={shown} selectedId={selected?.id ?? null} onSelect={onSelect} />
}
