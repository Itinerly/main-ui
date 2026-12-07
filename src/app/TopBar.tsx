import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
import { Monitor, Moon, Sun } from 'lucide-react'
import type { MouseEvent, ReactNode } from 'react'
import { usePlanner } from '@/features/planner'
import { type Theme, useThemeStore } from '@/shared/lib/theme'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip'

const NEXT_THEME: Record<Theme, Theme> = { system: 'light', light: 'dark', dark: 'system' }
const THEME_ICON = { system: Monitor, light: Sun, dark: Moon }
const THEME_LABEL = { system: 'Theme: system', light: 'Theme: light', dark: 'Theme: dark' }

function ThemeToggle() {
  const theme = useThemeStore((s) => s.theme)
  const setTheme = useThemeStore((s) => s.setTheme)
  const Icon = THEME_ICON[theme]
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`${THEME_LABEL[theme]}. Switch theme`}
          onClick={() => setTheme(NEXT_THEME[theme])}
        >
          <Icon />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{THEME_LABEL[theme]}</TooltipContent>
    </Tooltip>
  )
}

const tabClass = (active: boolean) =>
  cn(
    'rounded-md px-3 py-1.5 font-medium transition-colors hover:bg-accent',
    active ? 'bg-accent text-accent-foreground' : 'text-muted-foreground',
  )

function Tab({
  href,
  active,
  onClick,
  children,
}: {
  href: string
  active: boolean
  onClick: (e: MouseEvent) => void
  children: ReactNode
}) {
  return (
    <a
      href={href}
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={tabClass(active)}
    >
      {children}
    </a>
  )
}

/** Brand, the two tabs, and the theme switch. */
export function TopBar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const lastPlanHref = usePlanner((s) => s.lastHref)
  const navigate = useNavigate()

  // Plan returns to the exact page you left: the form, the list or one route.
  const toPlan = (event: MouseEvent) => {
    event.preventDefault()
    navigate({ href: lastPlanHref })
  }

  return (
    <header className="z-20 flex h-12 shrink-0 items-center gap-4 border-b bg-card px-4">
      <Link to="/plan" className="text-base font-bold tracking-tight text-heading">
        itinerly
      </Link>
      <nav className="flex gap-1" aria-label="Main">
        <Tab href={lastPlanHref} active={pathname.startsWith('/plan')} onClick={toPlan}>
          Plan
        </Tab>
        <Link to="/explore" className={tabClass(pathname.startsWith('/explore'))}>
          Explore
        </Link>
      </nav>
      <div className="ml-auto">
        <ThemeToggle />
      </div>
    </header>
  )
}
