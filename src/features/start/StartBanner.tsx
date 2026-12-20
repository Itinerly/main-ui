import { useLayoutEffect, useRef, useState } from 'react'
import { routeColor } from '@/shared/lib/colors'
import { useTheme } from '@/shared/lib/theme'

/** The size the drawing is made for. It grows to the banner's shape from here, never below. */
const WIDTH = 390
const MIN_HEIGHT = 300

const STREET = 8
const CORNER = 20
/** How round the route's turns are. */
const TURN = 24

/** The banner's size in the drawing's units: as wide or as tall as the drawing, or more. */
function useDrawingSize() {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: WIDTH, height: MIN_HEIGHT })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const scale = Math.min(el.clientWidth / WIDTH, el.clientHeight / MIN_HEIGHT)
      if (scale > 0) setSize({ width: el.clientWidth / scale, height: el.clientHeight / scale })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return { ref, ...size }
}

/**
 * A city seen from above, with a day's route drawn through its blocks. The route and the streets
 * are gaps down to the panel, so it follows the theme. The blocks come in from the top and end at
 * the bottom, and both they and the route stretch, so the drawing fills a banner of any height.
 */
export function StartBanner() {
  const theme = useTheme()
  const [blue, green, clay] = [0, 1, 2].map((i) => routeColor(i, theme))
  const { ref, width, height } = useDrawingSize()

  // What a wider banner adds on each side goes to the outer blocks.
  const side = (width - WIDTH) / 2
  const right = WIDTH + side
  const crossing = height * 0.44
  // The route's heights, from its highest line to its start.
  const [top, stop, bend, end, start] = [0.31, 0.475, 0.66, 0.81, 0.825].map(
    (share) => height * share,
  ) as [number, number, number, number, number]

  /** A block that starts above the banner, or at `y`. Only the corners in view are round. */
  const block = (x: number, to: number, y = -CORNER, bottom = height) => ({
    x,
    y,
    width: to - x,
    height: bottom - y,
    rx: CORNER,
  })

  return (
    <div ref={ref} className="relative min-h-[232px] flex-1 overflow-hidden">
      <svg
        viewBox={`${-side} 0 ${width} ${height}`}
        aria-hidden
        className="absolute inset-0 size-full"
      >
        {/* Half a unit over the edge, so that no seam shows along it. */}
        <rect {...block(-side - 0.5, 208)} fill={blue} />
        <rect {...block(208 + STREET, right + CORNER, -CORNER, crossing)} fill={clay} />
        <rect {...block(208 + STREET, 288, crossing + STREET)} className="fill-foreground" />
        <rect {...block(288 + STREET, right + CORNER, crossing + STREET)} fill={green} />
        <path
          d={[
            `M60 ${start}V${bend + TURN}Q60 ${bend} ${60 + TURN} ${bend}`,
            `H${150 - TURN}Q150 ${bend} 150 ${bend - TURN}`,
            `V${top + TURN}Q150 ${top} ${150 + TURN} ${top}`,
            `H${340 - TURN}Q340 ${top} 340 ${top + TURN}V${end}`,
          ].join('')}
          pathLength="1"
          fill="none"
          strokeWidth="12"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="1"
          className="animate-route-draw stroke-panel"
        />
        <g strokeWidth="8" className="stroke-panel">
          <circle cx="60" cy={start} r="16" fill={blue} />
          <circle cx="150" cy={stop} r="14" fill={blue} />
          <circle cx="256" cy={top} r="14" fill={clay} />
        </g>
        <circle cx="340" cy={end} r="22" className="fill-panel" />
      </svg>
    </div>
  )
}
