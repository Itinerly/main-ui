import { cn } from '@/shared/lib/utils'

/** A route's letter in its colour, which it takes from `--route`. */
export function RouteBadge({ letter, className }: { letter: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid size-8 shrink-0 place-items-center rounded-full bg-(--route) text-sm font-bold text-on-color',
        className,
      )}
    >
      {letter}
    </span>
  )
}
