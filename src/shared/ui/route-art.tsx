import { routeColor } from '@/shared/lib/colors'
import { useTheme } from '@/shared/lib/theme'

/** Three ways from one place to another, in the colours the first three routes will have. */
const ROUTES = [
  'M12 36C50 36 50 12 90 12S150 30 228 30',
  'M12 36H228',
  'M12 36C50 36 56 60 104 60S170 44 228 44',
]

/** Waiting for routes: three of them draw themselves from one start, over and over. */
export function RouteLoader() {
  const theme = useTheme()
  return (
    <svg width="240" height="72" viewBox="0 0 240 72" aria-hidden className="max-w-full">
      {ROUTES.map((d, i) => (
        <path
          key={d}
          d={d}
          pathLength="1"
          fill="none"
          stroke={routeColor(i, theme)}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray="1"
          className="animate-route-loop"
        />
      ))}
      <circle cx="12" cy="36" r="6" strokeWidth="4" className="fill-card stroke-foreground" />
    </svg>
  )
}

/** Something went wrong: a route that stops short of where it was going. */
export function BrokenRoute() {
  return (
    <svg width="240" height="72" viewBox="0 0 240 72" aria-hidden className="max-w-full">
      <g fill="none" strokeWidth="5" strokeLinecap="round">
        <path d="M12 48C56 48 56 20 104 30" className="stroke-link" />
        <path d="M142 40C180 50 184 24 218 24" strokeDasharray="0.1 11" className="stroke-edge" />
        <path d="M116 27l14 14M130 27l-14 14" className="stroke-destructive" />
      </g>
      <circle cx="12" cy="48" r="6" strokeWidth="4" className="fill-card stroke-foreground" />
      <circle cx="228" cy="24" r="6" strokeWidth="4" className="fill-card stroke-edge" />
    </svg>
  )
}
