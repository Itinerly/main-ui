import { Segmented } from '@/shared/ui/segmented'
import { AlternativeCard } from './AlternativeCard'
import { type Plan, type SortKey, sortAlternatives } from './model'

const SORTS: { value: SortKey; label: string }[] = [
  { value: 'score', label: 'Score' },
  { value: 'travel', label: 'Travel' },
  { value: 'walking', label: 'Walking' },
]

/** Best score first, or least travel, or least walking. */
export function RouteSort({
  value,
  onChange,
}: {
  value: SortKey
  onChange: (sort: SortKey) => void
}) {
  return (
    <Segmented
      label="Sort routes by"
      options={SORTS}
      value={value}
      onChange={onChange}
      className="min-w-0 flex-1"
    />
  )
}

interface AlternativeListProps {
  plan: Plan
  requested: number
  sort: SortKey
  hrefFor: (id: string) => string
  onOpen: (id: string) => void
}

export function AlternativeList({ plan, requested, sort, hrefFor, onOpen }: AlternativeListProps) {
  const alternatives = sortAlternatives(plan.alternatives, sort)
  return (
    <div className="flex flex-col gap-3">
      {alternatives.map((alternative) => (
        <AlternativeCard
          key={alternative.id}
          alternative={alternative}
          href={hrefFor(alternative.id)}
          onOpen={onOpen}
        />
      ))}

      {alternatives.length < requested && (
        <p className="text-[13px] text-muted-foreground">
          The solver found {alternatives.length === 1 ? 'only one route' : 'fewer distinct routes'}{' '}
          for these settings. A longer day usually gives more.
        </p>
      )}
    </div>
  )
}
