import { ListChecks, type LucideIcon, MapPin, Route } from 'lucide-react'
import type { LastRoute } from '@/features/planner'
import { cn } from '@/shared/lib/utils'
import { Brand } from '@/shared/ui/brand'
import { Button } from '@/shared/ui/button'
import { LastRouteCard } from './LastRouteCard'
import { StartBanner } from './StartBanner'

const STEPS: { Icon: LucideIcon; title: string; text: string }[] = [
  {
    Icon: MapPin,
    title: 'Choose a city',
    text: 'Say what you like and what to skip.',
  },
  { Icon: Route, title: 'Compare routes', text: 'See your options side by side on the map.' },
  { Icon: ListChecks, title: 'Follow your day', text: 'Every stop, walk and ride, in order.' },
]

interface StartScreenProps {
  /** The route opened last on this device. Without one, the screen says how planning works. */
  lastRoute: LastRoute | null
  onOpenLast: (route: LastRoute) => void
  onPlan: () => void
}

/** The first thing anyone sees: what the app does, or the way back to the last route. */
export function StartScreen({ lastRoute, onOpenLast, onPlan }: StartScreenProps) {
  return (
    <div className="flex min-h-full flex-col">
      <StartBanner />
      <div className="flex shrink-0 flex-col gap-4 px-4 pt-6 pb-safe">
        <Brand />
        {/* The steps take more room than a last route, and all of it has to fit a small phone. */}
        <div className={cn('mt-2 flex flex-col gap-2', lastRoute ? 'mb-6' : 'mb-2')}>
          <h1 className="font-serif text-[32px] leading-[1.05] font-normal tracking-[-0.4px] text-balance">
            Your day in the city, planned
          </h1>
          {!lastRoute && (
            <p className="text-[15px] leading-[1.5] text-pretty text-secondary-foreground">
              Itinerly builds a route around the places you care about.
            </p>
          )}
        </div>

        {lastRoute ? (
          <section className="flex flex-col gap-2" aria-labelledby="last-route">
            <h2 id="last-route" className="text-[13px] font-normal text-muted-foreground">
              Your last route
            </h2>
            <LastRouteCard route={lastRoute} onOpen={() => onOpenLast(lastRoute)} />
          </section>
        ) : (
          <ol className="flex flex-col gap-2.5">
            {STEPS.map(({ Icon, title, text }) => (
              <li key={title} className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-control bg-control text-link">
                  <Icon className="size-[18px]" strokeWidth={1.8} aria-hidden />
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className="text-[15px] leading-tight font-semibold">{title}</span>
                  <span className="text-[13px] text-muted-foreground">{text}</span>
                </span>
              </li>
            ))}
          </ol>
        )}

        <div className="flex flex-col gap-2.5">
          <Button size="lg" onClick={onPlan} className="cursor-pointer">
            {lastRoute ? 'Plan a new trip' : 'Plan a trip'}
          </Button>
          <p className="text-center text-xs text-label">
            No account. Your last route is stored on this device.
          </p>
        </div>
      </div>
    </div>
  )
}
