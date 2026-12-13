import { Link, useNavigate } from '@tanstack/react-router'
import { Moon, Sun } from 'lucide-react'
import type { MouseEvent } from 'react'
import { useArea } from '@/features/area'
import { usePlanner } from '@/features/planner'
import { type Theme, useThemeStore } from '@/shared/lib/theme'
import { cn } from '@/shared/lib/utils'
import { Brand } from '@/shared/ui/brand'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip'
import { useShownPath } from './shownPath'

const NEXT_THEME: Record<Theme, Theme> = { light: 'dark', dark: 'light' }
const THEME_ICON = { light: Sun, dark: Moon }
const THEME_LABEL = { light: 'Theme: light', dark: 'Theme: dark' }

function ThemeToggle() {
  const theme = useThemeStore((s) => s.theme)
  const setTheme = useThemeStore((s) => s.setTheme)
  const Icon = THEME_ICON[theme]
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={`${THEME_LABEL[theme]}. Switch theme`}
          onClick={() => setTheme(NEXT_THEME[theme])}
          className="grid size-10 shrink-0 place-items-center rounded-control bg-control text-foreground transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Icon className="size-[18px]" strokeWidth={1.8} aria-hidden />
        </button>
      </TooltipTrigger>
      <TooltipContent>{THEME_LABEL[theme]}</TooltipContent>
    </Tooltip>
  )
}

const tabClass = (active: boolean) =>
  cn(
    'grid h-8 place-items-center rounded-sm font-serif text-[17px] transition-colors',
    'focus-visible:outline-2 focus-visible:outline-ring',
    active ? 'bg-raised text-foreground' : 'text-muted-foreground hover:text-foreground',
  )

/** Top of the sidebar: the brand, the city (which leads to the picker), the theme switch, and Plan / Explore. */
export function SidebarHeader() {
  const area = useArea()
  const pathname = useShownPath()
  const lastPlanHref = usePlanner((s) => s.lastHref)
  const navigate = useNavigate()
  const onPlan = !pathname.startsWith('/explore')

  // Plan returns to the exact page you left: the form, the list or one route.
  const toPlan = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
    event.preventDefault()
    navigate({ href: lastPlanHref })
  }

  return (
    <header className="shrink-0 px-4 py-2.5">
      <div className="flex h-10 items-center gap-2.5">
        <Link
          to="/"
          aria-label="Itinerly, start page"
          className="rounded-control focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Brand />
        </Link>
        <Tooltip>
          <TooltipTrigger asChild>
            <Link
              to="/city"
              aria-label={`${area.name}. Change city`}
              // The ::after makes it as tall to the touch as the theme switch beside it.
              className="relative ml-auto rounded-badge bg-control px-[11px] py-2 text-[11px] font-medium uppercase leading-none tracking-[2.6px] text-secondary-foreground transition-colors after:absolute after:-inset-1.5 hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              {area.name}
            </Link>
          </TooltipTrigger>
          <TooltipContent>Change city</TooltipContent>
        </Tooltip>
        <ThemeToggle />
      </div>
      <div className="-mx-4 my-2.5 h-px bg-border" />
      <nav aria-label="Mode" className="grid grid-cols-2 gap-1 rounded-control bg-sunken p-1">
        <a
          href={lastPlanHref}
          onClick={toPlan}
          aria-current={onPlan ? 'page' : undefined}
          className={tabClass(onPlan)}
        >
          Plan a trip
        </a>
        <Link
          to="/explore"
          aria-current={onPlan ? undefined : 'page'}
          className={tabClass(!onPlan)}
        >
          Explore places
        </Link>
      </nav>
    </header>
  )
}
