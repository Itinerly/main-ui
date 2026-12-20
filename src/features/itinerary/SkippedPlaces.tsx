import { placeName, usePois } from '@/features/pois'
import { counted } from '@/shared/lib/format'
import { Notice } from '@/shared/ui/notice'
import type { Alternative } from './model'

type Skipped = Pick<Alternative, 'skipped'>

/** The names of the places, or null until the area's places have loaded. */
function useNames(ids: string[]): string | null {
  const { data: pois } = usePois(ids.length > 0)
  return pois ? ids.map((id) => placeName(id, pois)).join(' · ') : null
}

/** On a route's card: the must-visit places it has no room for. */
export function SkippedLine({ skipped }: Skipped) {
  const names = useNames(skipped)
  if (skipped.length === 0) return null
  return (
    <p className="text-[13px] text-warning">
      {counted(skipped.length, 'must-visit place')} left out{names && `: ${names}`}
    </p>
  )
}

/** On an open route: the same, and what helps. */
export function SkippedNotice({ skipped }: Skipped) {
  const names = useNames(skipped)
  if (skipped.length === 0) return null
  return (
    <Notice
      tone="warning"
      title={`${counted(skipped.length, 'must-visit place')} did not fit`}
      className="text-[13px]"
    >
      {names && <p>{names}</p>}
      <p>Add time, or remove a must-visit place.</p>
    </Notice>
  )
}
