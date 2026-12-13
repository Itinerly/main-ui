import { Ban, Pin } from 'lucide-react'
import type { PlacePick } from './search'

/** Next to a place's name in a list: whether it was picked to always or never be visited. */
export function PlaceMark({ pick }: { pick: PlacePick | undefined }) {
  if (!pick) return null
  const must = pick === 'must'
  const Icon = must ? Pin : Ban
  return (
    <Icon
      role="img"
      aria-label={must ? 'Must visit' : 'Never visit'}
      className={must ? 'size-4 shrink-0 text-success' : 'size-4 shrink-0 text-destructive'}
      strokeWidth={1.8}
    />
  )
}
