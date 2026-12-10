import { LocateFixed, Minus, Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { useMainMap } from './MapView'

function ControlButton({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid size-11 place-items-center rounded-control border border-edge bg-overlay text-overlay-foreground transition-colors hover:text-heading focus-visible:outline-2 focus-visible:outline-ring [&_svg]:size-[18px]"
    >
      {children}
    </button>
  )
}

/**
 * Zoom in, zoom out and centre, stacked in the map's bottom-right corner. What "centre" frames
 * depends on the page (the city, or the plan), so the shell passes it in.
 */
export function MapControls({ onCentre }: { onCentre: () => void }) {
  const map = useMainMap()
  return (
    <div className="flex flex-col gap-2.5">
      <ControlButton label="Zoom in" onClick={() => map?.zoomIn()}>
        <Plus strokeWidth={1.8} aria-hidden />
      </ControlButton>
      <ControlButton label="Zoom out" onClick={() => map?.zoomOut()}>
        <Minus strokeWidth={1.8} aria-hidden />
      </ControlButton>
      <ControlButton label="Centre the map" onClick={onCentre}>
        <LocateFixed strokeWidth={1.8} aria-hidden />
      </ControlButton>
    </div>
  )
}
