import { Loader2 } from 'lucide-react'
import { useCity } from '@/features/city'
import { Notice } from '@/shared/ui/notice'
import { CATEGORIES, CATEGORY_ORDER } from './categories'
import { usePois } from './queries'

/** A small floating card over the map: how many places there are and what the icons mean. */
export function ExplorePanel({ planShown }: { planShown: boolean }) {
  const city = useCity()
  const { data: pois, isPending, error, refetch } = usePois()
  const legend = CATEGORY_ORDER.filter((category) => CATEGORIES[category].mapGlyph)

  return (
    <section className="pointer-events-auto flex w-76 max-w-[calc(100vw-1.5rem)] flex-col gap-3 rounded-lg border bg-card p-4 shadow-md">
      <header className="flex flex-col gap-0.5">
        <h2 className="text-base">Explore {city.name}</h2>
        <p className="text-muted-foreground">
          {isPending && (
            <span className="inline-flex items-center gap-1.5">
              <Loader2 className="size-3.5 animate-spin" aria-hidden /> Loading places…
            </span>
          )}
          {pois && `${pois.length} places. Click one for details.`}
        </p>
      </header>

      {error && (
        <Notice
          tone="error"
          title="Could not load places"
          action={
            <button
              type="button"
              className="font-medium text-primary hover:underline"
              onClick={() => refetch()}
            >
              Try again
            </button>
          }
        >
          {error.message}
        </Notice>
      )}

      <ul
        className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs max-md:hidden"
        aria-label="Map legend"
      >
        {legend.map((category) => {
          const { label, Icon, color } = CATEGORIES[category]
          return (
            <li key={category} className="flex min-w-0 items-center gap-1.5">
              <span
                className="grid size-4 shrink-0 place-items-center rounded-full"
                style={{ background: color }}
              >
                <Icon className="size-2.5 text-on-color" aria-hidden />
              </span>
              <span className="truncate">{label}</span>
            </li>
          )
        })}
        <li className="flex items-center gap-1.5">
          <span
            className="ml-1 size-2.5 rounded-full ring-2 ring-on-color"
            style={{ background: CATEGORIES.other.color }}
          />
          <span>Other</span>
        </li>
      </ul>

      {planShown && (
        <p className="border-t pt-2 text-xs text-muted-foreground">
          Your plan stays on the map. Press Plan to get back to it.
        </p>
      )}
    </section>
  )
}
