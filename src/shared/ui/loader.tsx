import { routeColor } from '@/shared/lib/colors'

/** Three routes drawing themselves from one start, over and over: routes are being built. */
const ROUTES = [
  'M12 36C50 36 50 12 90 12S150 30 228 30',
  'M12 36H228',
  'M12 36C50 36 56 60 104 60S170 44 228 44',
]

export function RouteLoader() {
  return (
    <svg width="240" height="72" viewBox="0 0 240 72" aria-hidden className="max-w-full">
      {ROUTES.map((d, i) => (
        <path
          key={d}
          d={d}
          pathLength="1"
          fill="none"
          stroke={routeColor(i)}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray="1"
          className="animate-route-loop"
        />
      ))}
      <circle cx="12" cy="36" r="6" strokeWidth="4" className="fill-bg stroke-ink" />
    </svg>
  )
}
