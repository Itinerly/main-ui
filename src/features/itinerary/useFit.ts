import { useEffect } from 'react'
import { type LngLat, useMainMap } from '@/features/map'
import { PANEL_PX, useDesktop } from '@/shared/lib/layout'

/**
 * Fits the map to the points, in the part of it that shows: `coveredPx` is how much of its bottom
 * the sheet hides; on desktop the panel hides the left side instead. Pass a stable `points`.
 */
export function useFit(points: LngLat[], coveredPx: number) {
  const map = useMainMap()
  const desktop = useDesktop()
  useEffect(() => {
    if (!map || points.length === 0) return
    const lons = points.map(([lon]) => lon)
    const lats = points.map(([, lat]) => lat)
    const bounds: [LngLat, LngLat] = [
      [Math.min(...lons), Math.min(...lats)],
      [Math.max(...lons), Math.max(...lats)],
    ]
    map.fitBounds(bounds, {
      padding: desktop
        ? { top: 80, left: PANEL_PX + 48, right: 140, bottom: 48 }
        : { top: 110, left: 48, right: 48, bottom: coveredPx + 48 },
      maxZoom: 16,
      duration: 600,
    })
  }, [map, points, coveredPx, desktop])
}
