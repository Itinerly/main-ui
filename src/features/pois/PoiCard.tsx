import { ArrowUpRight, X } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Poi } from '@/api'
import { cn } from '@/shared/lib/utils'
import { CATEGORIES } from './categories'
import { poiName, todayHours, typicalVisit } from './poi'

const NOT_LISTED = 'Not listed'

const WHEELCHAIR = { yes: 'Accessible', limited: 'Limited', no: 'Not accessible' } as const

function hoursToday(poi: Poi): { text: string; open: boolean } {
  const hours = todayHours(poi)
  if (hours.kind === 'unknown') return { text: NOT_LISTED, open: false }
  if (hours.kind === 'closed') return { text: 'Closed today', open: false }
  const windows = hours.windows.map((w) => `${w.start} – ${w.end}`).join(', ')
  return { text: `Open · ${windows}`, open: true }
}

function entry(poi: Poi): string {
  const free = poi.attributes.free_entry
  return free === true ? 'Free' : free === false ? 'Paid' : NOT_LISTED
}

function Fact({
  label,
  children,
  className,
}: {
  label: string
  children: string
  className?: string
}) {
  return (
    <div className="flex justify-between gap-4 py-1.5">
      <dt className="shrink-0 text-label">{label}</dt>
      <dd className={cn('text-right text-foreground', className)}>{children}</dd>
    </div>
  )
}

export interface PoiCardProps {
  poi: Poi
  onClose: () => void
  /** What can be done with the place, under what is known about it. */
  actions?: ReactNode
}

/** Everything worth knowing about one place, sized for a map popup, or on phones for a sheet. */
export function PoiCard({ poi, onClose, actions }: PoiCardProps) {
  const description = poi.description_en ?? poi.description_pl
  const hours = hoursToday(poi)
  const wheelchair = poi.attributes.wheelchair
  return (
    <article className="flex flex-col gap-3 overflow-y-auto overscroll-contain border-edge bg-card p-4 text-foreground shadow-[0_18px_48px_rgb(0_0_0/0.45)] max-md:rounded-t-panel max-md:border-t max-md:pb-safe md:max-h-[calc(100dvh-120px)] md:w-[340px] md:rounded-card md:border">
      <header className="flex items-start gap-3">
        <h2 className="flex-1 font-serif text-[24px] leading-[1.1] font-normal">{poiName(poi)}</h2>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="-mt-1.5 -mr-2 grid size-9 shrink-0 place-items-center rounded-control text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          <X className="size-[18px]" strokeWidth={1.8} aria-hidden />
        </button>
      </header>

      <ul className="flex flex-wrap gap-1.5" aria-label="Kinds of place">
        {poi.categories.map((category) => (
          <li
            key={category}
            className="rounded-badge border border-edge bg-accent px-3 py-[5px] text-[12.5px] text-foreground/85"
          >
            {CATEGORIES[category].label}
          </li>
        ))}
      </ul>

      {description && (
        <p className="line-clamp-3 shrink-0 text-[13.5px] md:line-clamp-5 leading-[1.55] text-secondary-foreground">
          {description}
        </p>
      )}

      <dl className="flex flex-col border-t border-divider pt-1.5 text-[13.5px]">
        <Fact label="Hours today" className={hours.open ? 'text-success' : undefined}>
          {hours.text}
        </Fact>
        <Fact label="Typical visit">{typicalVisit(poi) ?? NOT_LISTED}</Fact>
        <Fact label="Entry">{entry(poi)}</Fact>
        <Fact label="Wheelchair">{wheelchair ? WHEELCHAIR[wheelchair] : NOT_LISTED}</Fact>
        <Fact label="Address">{poi.address ?? NOT_LISTED}</Fact>
      </dl>

      {actions}

      <a
        href={poi.google_maps_url}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1.5 self-start text-[13.5px] font-medium text-link hover:text-foreground"
      >
        Open in Google Maps
        <ArrowUpRight className="size-3.5" strokeWidth={2} aria-hidden />
      </a>
    </article>
  )
}
