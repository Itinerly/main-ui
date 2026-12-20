import { Button } from '@/shared/ui/button'
import { usePlacePicks } from './places'
import type { PlanSearch } from './search'

/** Under the results once their places were picked or banned: solving again is a click away. */
export function ReplanBar({ onReplan }: { onReplan: (search: PlanSearch) => void }) {
  const { settings, changed, undo } = usePlacePicks()
  if (!changed) return null
  return (
    <div className="sticky bottom-0 z-10 mt-auto flex flex-col gap-2.5 border-t bg-panel px-4 pt-3 pb-safe">
      <p role="status" className="text-[13px] text-muted-foreground">
        You changed which places to visit.
      </p>
      <div className="flex gap-2">
        <Button type="button" variant="outline" size="lg" onClick={undo}>
          Undo
        </Button>
        <Button type="button" size="lg" className="flex-1" onClick={() => onReplan(settings)}>
          Plan again
        </Button>
      </div>
    </div>
  )
}
