import { type MouseEvent, useEffect, useRef } from 'react'
import { formatMinutes } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { useHover } from './hover'
import type { Alternative } from './model'
import { Stat } from './Stat'
import { useRouteColor } from './useRouteColor'

const MAX_LISTED = 6

interface AlternativeCardProps {
  alternative: Alternative
  href: string
  onOpen: (id: string) => void
}

/** One alternative in the list. Hovering or focusing it lights up its line on the map. */
export function AlternativeCard({ alternative, href, onOpen }: AlternativeCardProps) {
  const { id, number, score, totals } = alternative
  const color = useRouteColor(alternative)
  const hovered = useHover((s) => s.ids.includes(id))
  const hoveredFromMap = useHover((s) => s.source === 'map')
  const setHover = useHover((s) => s.set)
  const clearHover = useHover((s) => s.clear)
  const ref = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    if (hovered && hoveredFromMap) ref.current?.scrollIntoView({ block: 'nearest' })
  }, [hovered, hoveredFromMap])

  const places = alternative.days.flatMap((day) => day.stops.filter((s) => s.kind === 'place'))
  const listed = places.slice(0, MAX_LISTED)

  const open = (event: MouseEvent) => {
    // Let modified clicks open a new tab as links normally do.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
    event.preventDefault()
    onOpen(id)
  }

  return (
    <a
      ref={ref}
      href={href}
      onClick={open}
      onMouseEnter={() => setHover([id], 'list')}
      onMouseLeave={clearHover}
      onFocus={() => setHover([id], 'list')}
      onBlur={clearHover}
      style={{ '--route': color } as React.CSSProperties}
      className={cn(
        'flex flex-col gap-3.5 rounded-card border bg-card px-5 py-[18px] text-foreground transition-colors',
        'outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--route)',
        hovered ? 'border-(--route)' : 'border-card-border',
      )}
    >
      <header className="flex items-center gap-2.5">
        <span className="size-2.5 shrink-0 rounded-full bg-(--route)" aria-hidden />
        <h3 className="text-[17px] font-semibold text-foreground">Route {number}</h3>
        <span className="ml-auto rounded-badge bg-badge px-[11px] py-[5px] text-[13px] font-semibold text-link">
          Score {Math.round(score)}
        </span>
      </header>

      <ol className="flex flex-col gap-1.5">
        {listed.map((stop) => (
          <li
            key={`${stop.id}-${stop.number}`}
            className="flex gap-2.5 text-sm leading-[1.4] text-foreground/85"
          >
            <span className="w-3.5 shrink-0 text-right text-faint">{stop.number}</span>
            <span className="min-w-0">{stop.name}</span>
          </li>
        ))}
        {places.length > MAX_LISTED && (
          <li className="pl-6 text-sm text-faint">and {places.length - MAX_LISTED} more</li>
        )}
      </ol>

      <dl className="grid grid-cols-4 gap-2 border-t border-divider pt-3.5">
        <Stat label="Places" value={String(totals.places)} />
        <Stat label="Visiting" value={formatMinutes(totals.visitMinutes)} />
        <Stat label="Travel" value={formatMinutes(totals.travelMinutes)} />
        <Stat label="Walking" value={formatMinutes(totals.walkingMinutes)} />
      </dl>
    </a>
  )
}
