import { useEffect } from 'react'
import type { Poi } from '@/api'
import { useMainMap } from '@/features/map'
import { PANEL_PX, useDesktop } from '@/shared/lib/layout'
import { PlaceDots } from './PlaceDots'
import { useFitOnce } from './useFitOnce'

const NO_PINS: [] = []
/** Room for the header above the map's free part, and around a dot at its other edges. */
const TOP_PX = 96
const EDGE_PX = 24
/** Close enough that no dot is merged with its neighbours. */
const CLOSE_ZOOM = 15

/** The places as dots, with the selected one kept where the sheet does not hide it. */
export function ExploreMap({
  all,
  shown,
  selected,
  coveredPx,
  onSelect,
}: {
  all: Poi[]
  shown: Poi[]
  selected: Poi | undefined
  coveredPx: number
  onSelect: (id: string | null) => void
}) {
  const map = useMainMap()
  const desktop = useDesktop()
  useFitOnce(all, NO_PINS)

  useEffect(() => {
    if (!map || !selected) return
    const { clientWidth: width, clientHeight: height } = map.getContainer()
    const left = desktop ? PANEL_PX : 0
    const bottom = desktop ? height : height - coveredPx
    const { lon, lat } = selected.location
    const { x, y } = map.project([lon, lat])
    const inSight = x > left + EDGE_PX && x < width - EDGE_PX && y > TOP_PX && y < bottom - EDGE_PX
    if (inSight) return
    map.easeTo({
      center: [lon, lat],
      zoom: Math.max(map.getZoom(), CLOSE_ZOOM),
      offset: [left / 2, (TOP_PX + bottom - height) / 2],
    })
  }, [map, selected, coveredPx, desktop])

  return <PlaceDots pois={shown} selectedId={selected?.id ?? null} onSelect={onSelect} />
}
