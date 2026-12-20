import { cn } from '@/shared/lib/utils'

function Swatch({ dash, className }: { dash?: string; className?: string }) {
  return (
    <svg width="30" height="6" aria-hidden className={cn('shrink-0', className)}>
      <path
        d="M3 3H27"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray={dash}
      />
    </svg>
  )
}

/** What the three kinds of route line mean. Shown over the map while routes are drawn. */
export function RouteLegend() {
  return (
    <ul
      aria-label="Map legend"
      className="flex items-center gap-[22px] rounded-control border border-edge bg-overlay px-[18px] py-3 text-[13px] text-overlay-foreground"
    >
      <li className="flex items-center gap-2.5">
        <Swatch />
        Ride
      </li>
      <li className="flex items-center gap-2.5">
        <Swatch dash="5 6" />
        Walk
      </li>
      <li className="flex items-center gap-2.5">
        <Swatch dash="0.1 6" className="text-warning" />
        Estimated
      </li>
    </ul>
  )
}
