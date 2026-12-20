import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { CityPicker } from '@/features/area'
import { switchArea } from '@/features/planner'
import { Brand } from '@/shared/ui/brand'

/** Which city to plan in: the step before the form, and where the header's city leads back to. */
function CityPage() {
  const navigate = useNavigate()
  const pick = (slug: string) => {
    switchArea(slug)
    navigate({ to: '/plan' })
  }
  return (
    <div className="flex min-h-full flex-col gap-4 px-4 pt-4 pb-safe">
      <Link
        to="/"
        aria-label="Itinerly, start page"
        className="self-start rounded-control focus-visible:outline-2 focus-visible:outline-ring"
      >
        <Brand />
      </Link>
      <div className="flex flex-col gap-1.5">
        <h1 className="font-serif text-[32px] leading-[1.05] font-normal tracking-[-0.4px]">
          Where to next?
        </h1>
        <p className="text-sm leading-[1.5] text-secondary-foreground">
          Choose the city to plan your day in.
        </p>
      </div>
      <CityPicker onPick={pick} />
      <p className="mt-auto text-center text-xs text-label">
        No account. Your last route is stored on this device.
      </p>
    </div>
  )
}

export const Route = createFileRoute('/city')({ component: CityPage })
