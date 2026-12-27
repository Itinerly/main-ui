import { useEffect, useState } from 'react'
import { useMainMap } from '@/features/map'
import { routeColor } from '@/shared/lib/colors'

const SIZE_PX = 24
const RADIUS_PX = 10

/** The name of the pill in a route's colour, for `icon-image`. */
export const pillName = (index: number) => `pill-${routeColor(index)}`

function drawPill(color: string, outline: string): ImageData | null {
  const canvas = document.createElement('canvas')
  canvas.width = SIZE_PX
  canvas.height = SIZE_PX
  const context = canvas.getContext('2d')
  if (!context) return null
  context.beginPath()
  context.roundRect(1, 1, SIZE_PX - 2, SIZE_PX - 2, RADIUS_PX)
  context.fillStyle = color
  context.fill()
  context.strokeStyle = outline
  context.lineWidth = 2
  context.stroke()
  return context.getImageData(0, 0, SIZE_PX, SIZE_PX)
}

/**
 * Gives the map a pill per route colour, to stretch behind a text. True once it has them: a layer
 * must not ask for an image before.
 */
export function usePills(count: number, outline: string): boolean {
  const map = useMainMap()
  const [ready, setReady] = useState(0)
  useEffect(() => {
    if (!map) return
    const add = () => {
      for (let i = 0; i < count; i++) {
        const image = map.hasImage(pillName(i)) ? null : drawPill(routeColor(i), outline)
        if (!image) continue
        // Only the middle stretches, so that the corners stay round.
        const middle: [number, number][] = [[RADIUS_PX + 1, SIZE_PX - RADIUS_PX - 1]]
        map.addImage(pillName(i), image, {
          stretchX: middle,
          stretchY: middle,
          content: [6, 4, SIZE_PX - 6, SIZE_PX - 4],
        })
      }
      setReady(count)
    }
    // Undefined until the style has loaded; images cannot be added before.
    if (map.getStyle()) add()
    else map.once('style.load', add)
    return () => {
      map.off('style.load', add)
    }
  }, [map, count, outline])
  return ready >= count
}
