import { Label } from '@/shared/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui/select'
import { AlternativeCard } from './AlternativeCard'
import { type Plan, type SortKey, sortAlternatives } from './model'

const SORT_LABELS: Record<SortKey, string> = {
  score: 'Best score',
  travel: 'Least travel',
  walking: 'Least walking',
}

interface AlternativeListProps {
  plan: Plan
  requested: number
  sort: SortKey
  onSortChange: (sort: SortKey) => void
  hrefFor: (id: string) => string
  onOpen: (id: string) => void
}

export function AlternativeList({
  plan,
  requested,
  sort,
  onSortChange,
  hrefFor,
  onOpen,
}: AlternativeListProps) {
  const alternatives = sortAlternatives(plan.alternatives, sort)
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-end gap-2">
        <Label htmlFor="sort" className="font-normal text-muted-foreground">
          Sort by
        </Label>
        <Select value={sort} onValueChange={(value) => onSortChange(value as SortKey)}>
          <SelectTrigger id="sort" size="sm" className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(SORT_LABELS).map(([key, label]) => (
              <SelectItem key={key} value={key}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {alternatives.map((alternative) => (
        <AlternativeCard
          key={alternative.id}
          alternative={alternative}
          href={hrefFor(alternative.id)}
          onOpen={onOpen}
        />
      ))}

      {alternatives.length < requested && (
        <p className="text-muted-foreground">
          The solver found {alternatives.length === 1 ? 'only one route' : 'fewer distinct routes'}{' '}
          for these settings. A longer day or more interests usually gives more.
        </p>
      )}
    </div>
  )
}
