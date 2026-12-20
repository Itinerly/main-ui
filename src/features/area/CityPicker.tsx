import { ChevronRight, MapPin } from 'lucide-react'
import { useAreas } from './area'

/** The cities, each one click away from planning in it. */
export function CityPicker({ onPick }: { onPick: (slug: string) => void }) {
  const areas = useAreas()
  return (
    <ul className="flex flex-col gap-2" aria-label="Cities">
      {areas.map(({ slug, name, country }) => (
        <li key={slug}>
          <button
            type="button"
            onClick={() => onPick(slug)}
            className="group flex w-full cursor-pointer items-center gap-3 rounded-card border border-card-border bg-card px-3.5 py-2.5 text-left transition-colors hover:border-edge focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-control bg-badge text-link">
              <MapPin className="size-[18px]" strokeWidth={1.8} aria-hidden />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate text-[15px] font-semibold text-foreground">{name}</span>
              <span className="text-[13px] text-muted-foreground">{country}</span>
            </span>
            <ChevronRight
              className="size-4 shrink-0 text-faint transition-colors group-hover:text-foreground"
              strokeWidth={1.8}
              aria-hidden
            />
          </button>
        </li>
      ))}
    </ul>
  )
}
