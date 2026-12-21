import type { CSSProperties } from 'react'
import { cn } from '@/shared/lib/utils'

/** A route's letter in its colour (`color` comes from `routeColor`). */
export function RouteBadge({
  letter,
  color,
  size = 28,
  className,
}: {
  letter: string
  color: string
  size?: number
  className?: string
}) {
  return (
    <span
      aria-hidden
      style={{ background: color, width: size, height: size } as CSSProperties}
      className={cn(
        'grid shrink-0 place-items-center rounded-chip text-[15px] font-bold text-on-route',
        className,
      )}
    >
      {letter}
    </span>
  )
}
