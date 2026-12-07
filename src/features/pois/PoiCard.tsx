import { Accessibility, Clock, ExternalLink, Hourglass, Ticket } from 'lucide-react'
import type { Poi } from '@/api'
import { Badge } from '@/shared/ui/badge'
import { CATEGORIES } from './categories'
import { poiName, todayHours } from './poi'

function HoursLine({ poi }: { poi: Poi }) {
  const hours = todayHours(poi)
  if (hours.kind === 'unknown') return null
  const text =
    hours.kind === 'closed'
      ? 'Closed today'
      : `Open today ${hours.windows.map((w) => `${w.start}–${w.end}`).join(', ')}`
  return (
    <li className="flex items-center gap-2">
      <Clock className="size-3.5 text-muted-foreground" aria-hidden />
      {text}
    </li>
  )
}

/** Everything worth knowing about one place, sized for a map popup. */
export function PoiCard({ poi }: { poi: Poi }) {
  const visitMinutes = poi.visit_duration
  const description = poi.description_en ?? poi.description_pl
  return (
    <article className="flex w-72 max-w-full flex-col gap-3 p-4">
      <header className="flex flex-col gap-2 pr-4">
        <h3 className="text-base leading-snug">{poiName(poi)}</h3>
        <div className="flex flex-wrap gap-1">
          {poi.categories.map((category) => {
            const { label, Icon, color } = CATEGORIES[category]
            return (
              <Badge key={category} variant="secondary" className="gap-1 font-normal">
                <Icon className="size-3" style={{ color }} aria-hidden />
                {label}
              </Badge>
            )
          })}
        </div>
      </header>

      {poi.address && <p className="text-muted-foreground">{poi.address}</p>}

      <ul className="flex flex-col gap-1.5">
        <HoursLine poi={poi} />
        {visitMinutes && (
          <li className="flex items-center gap-2">
            <Hourglass className="size-3.5 text-muted-foreground" aria-hidden />
            Usually {visitMinutes.min_m}–{visitMinutes.max_m} min
          </li>
        )}
        {poi.attributes.free_entry && (
          <li className="flex items-center gap-2">
            <Ticket className="size-3.5 text-muted-foreground" aria-hidden />
            Free entry
          </li>
        )}
        {poi.attributes.wheelchair === 'yes' && (
          <li className="flex items-center gap-2">
            <Accessibility className="size-3.5 text-muted-foreground" aria-hidden />
            Wheelchair accessible
          </li>
        )}
      </ul>

      {description && <p className="line-clamp-4 text-muted-foreground">{description}</p>}

      <a
        href={poi.google_maps_url}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
      >
        Open in Google Maps
        <ExternalLink className="size-3.5" aria-hidden />
      </a>
    </article>
  )
}
