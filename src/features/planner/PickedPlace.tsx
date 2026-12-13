import { X } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { PlaceMark } from './PlaceMark'
import type { PlacePick } from './search'

interface PickedPlaceProps {
  pick: PlacePick
  name: string
  note?: string
  /** The note says why the place cannot be visited. */
  problem?: boolean
  onRemove: () => void
}

/** A row of a list of picked places, with the button that takes the pick back. */
export function PickedPlace({ pick, name, note, problem, onRemove }: PickedPlaceProps) {
  return (
    <li className="flex items-center gap-3 py-1 pr-1 pl-3.5">
      <PlaceMark pick={pick} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm">{name}</span>
        {note && (
          <span className={cn('text-xs', problem ? 'text-destructive' : 'text-muted-foreground')}>
            {note}
          </span>
        )}
      </span>
      <button
        type="button"
        aria-label={`Remove ${name}`}
        onClick={onRemove}
        className="grid size-9 shrink-0 place-items-center rounded-control text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      >
        <X className="size-4" strokeWidth={1.8} aria-hidden />
      </button>
    </li>
  )
}
