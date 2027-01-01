import { useEffect, useRef } from 'react'
import type { PoiSummary } from '@/api'
import type { StartPoint } from '@/features/city'
import { type LngLat, useMainMap } from '@/features/map'
import { PANEL_PX, useDesktop } from '@/shared/lib/layout'

/** About how much of the map's bottom the sheet hides; it is not at its height before the places load. */
const SHEET_PX = 240

/** Fits the city's places and the pins once, into the part of the map the sheet leaves free. */
export function useFitOnce(pois: PoiSummary[], pins: (StartPoint | null)[]) {
  const map = useMainMap()
  const desktop = useDesktop()
  const fitted = useRef(false)
  useEffect(() => {
    if (!map || fitted.current || pois.length === 0) return
    fitted.current = true
    const points = pois.map((p) => [p.location.lon, p.location.lat] as LngLat)
    for (const pin of pins) if (pin) points.push([pin.lon, pin.lat])
    const lons = points.map(([lon]) => lon)
    const lats = points.map(([, lat]) => lat)
    map.fitBounds(
      [
        [Math.min(...lons), Math.min(...lats)],
        [Math.max(...lons), Math.max(...lats)],
      ],
      {
        padding: desktop
          ? { top: 96, left: PANEL_PX + 40, right: 40, bottom: 40 }
          : { top: 96, left: 40, right: 40, bottom: SHEET_PX + 40 },
        maxZoom: 15,
        duration: 0,
      },
    )
  }, [map, pois, pins, desktop])
}
