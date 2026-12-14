import { X } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { PlaceMark } from './PlaceMark'
import { PICKS } from './picks'
import type { PlacePick } from './search'

export interface PickedPlace {
  id: string
  name: string
  note?: string
  /** The note says why the place cannot be visited. */
  problem?: boolean
}

interface PickedPlacesProps {
  pick: PlacePick
  places: PickedPlace[]
  /** Said in place of an empty list. */
  empty: string
  onRemove: (id: string) => void
}

/** The places picked one way, each with the button that takes the pick back. */
export function PickedPlaces({ pick, places, empty, onRemove }: PickedPlacesProps) {
  if (places.length === 0) {
    return (
      <p className="rounded-card border border-dashed border-control-border px-3.5 py-2.5 text-[13px] text-subtle">
        {empty}
      </p>
    )
  }
  return (
    <ul
      aria-label={PICKS[pick].label}
      className="flex flex-col divide-y divide-divider rounded-card border border-control-border bg-control"
    >
      {places.map(({ id, name, note, problem }) => (
        <li key={id} className="flex items-center gap-3 py-1 pr-1 pl-3.5">
          <PlaceMark pick={pick} />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-sm">{name}</span>
            {note && (
              <span
                className={cn('text-xs', problem ? 'text-destructive' : 'text-muted-foreground')}
              >
                {note}
              </span>
            )}
          </span>
          <button
            type="button"
            aria-label={`Remove ${name}`}
            onClick={() => onRemove(id)}
            className="grid size-9 shrink-0 place-items-center rounded-control text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            <X className="size-4" strokeWidth={1.8} aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  )
}
