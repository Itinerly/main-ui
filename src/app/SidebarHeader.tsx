import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
import { Moon, Sun } from 'lucide-react'
import type { MouseEvent } from 'react'
import { useArea } from '@/features/area'
import { usePlanner } from '@/features/planner'
import { type Theme, useThemeStore } from '@/shared/lib/theme'
import { cn } from '@/shared/lib/utils'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip'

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

function Logo() {
  return (
    <svg width="24" height="24" viewBox="0 0 28 28" fill="none" aria-hidden className="shrink-0">
      <path
        d="M7 22c0-6 8-5 8-11 0-3.5 3-6 6-4.5"
        className="stroke-foreground"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="7" cy="22" r="2.6" className="fill-link" />
    </svg>
  )
}

const tabClass = (active: boolean) =>
  cn(
    'grid h-10 place-items-center rounded-sm font-serif text-[19px] transition-colors',
    'focus-visible:outline-2 focus-visible:outline-ring',
    active ? 'bg-raised text-foreground' : 'text-muted-foreground hover:text-foreground',
  )

/** Top of the sidebar: the brand, the area, the theme switch, and Plan / Explore. */
export function SidebarHeader() {
  const area = useArea()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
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
    <header className="shrink-0 px-[22px] pt-3.5 pb-3">
      <div className="flex h-10 items-center gap-2.5">
        <Link
          to="/plan"
          aria-label="Itinerly, plan a day"
          className="flex items-center gap-2.5 rounded-control text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Logo />
          <span className="font-serif text-[28px] leading-none tracking-[-0.4px]">Itinerly</span>
        </Link>
        <span className="ml-auto truncate rounded-badge bg-control px-[11px] py-2 text-[11px] font-medium uppercase leading-none tracking-[2.6px] text-secondary-foreground">
          {area.name}
        </span>
        <ThemeToggle />
      </div>
      <div className="-mx-[22px] my-3.5 h-px bg-border" />
      <nav aria-label="Mode" className="grid grid-cols-2 gap-1 rounded-control bg-sunken p-1">
        <a
          href={lastPlanHref}
          onClick={toPlan}
          aria-current={onPlan ? 'page' : undefined}
          className={tabClass(onPlan)}
        >
          Plan a day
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
