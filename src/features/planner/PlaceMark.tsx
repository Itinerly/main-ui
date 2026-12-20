import { PICKS } from './picks'
import type { PlacePick } from './search'

/** Next to a place's name in a list: whether it was picked to always or never be visited. */
export function PlaceMark({ pick }: { pick: PlacePick | undefined }) {
  if (!pick) return null
  const { label, Icon } = PICKS[pick]
  return (
    <Icon
      role="img"
      aria-label={label}
      className={`size-4 shrink-0 ${pick === 'must' ? 'text-success' : 'text-destructive'}`}
      strokeWidth={1.8}
    />
  )
}
