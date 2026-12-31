import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { routeLetter, routeSummary, useSavedRoute } from '@/features/itinerary'
import { env } from '@/shared/config/env'
import { type MessageKey, useT } from '@/shared/i18n'
import { routeColor } from '@/shared/lib/colors'
import { Brand } from '@/shared/ui/brand'
import { Button } from '@/shared/ui/button'
import { Icon, type IconName } from '@/shared/ui/icon'
import { LanguageSwitch } from '@/shared/ui/language-switch'
import { RouteBadge } from '@/shared/ui/route-badge'

export const Route = createFileRoute('/')({ component: Start })

const STEPS: { icon: IconName; title: MessageKey; text: MessageKey }[] = [
  {
    icon: 'pin',
    title: 'start.step1.title',
    text: env.personalization ? 'start.step1.text' : 'start.step1.plain',
  },
  { icon: 'search', title: 'start.step2.title', text: 'start.step2.text' },
  { icon: 'check', title: 'start.step3.title', text: 'start.step3.text' },
]

/** The design's colour blocks with a route through them. */
function Hero({ tall, side }: { tall: boolean; side?: boolean }) {
  return (
    <svg
      aria-hidden
      width="390"
      height={tall || side ? 400 : 300}
      viewBox={tall || side ? '0 0 390 400' : '0 80 390 300'}
      preserveAspectRatio={side ? 'xMidYMid slice' : tall ? 'none' : 'xMidYMid slice'}
      className={side ? 'hidden size-full lg:block' : 'block w-full shrink-0 lg:hidden'}
    >
      <rect x="0" y="-24" width="208" height="424" rx="24" className="fill-route-a" />
      <rect x="216" y="-24" width="128" height="192" rx="24" className="fill-route-b" />
      <rect x="352" y="-24" width="62" height="192" rx="24" className="fill-surface" />
      <rect x="216" y="176" width="72" height="224" rx="24" className="fill-ink" />
      <rect x="296" y="176" width="118" height="224" rx="24" className="fill-route-c" />
      <path
        d="M60 330V286Q60 262 84 262H126Q150 262 150 238V144Q150 120 174 120H316Q340 120 340 144V322"
        fill="none"
        stroke="#ffffff"
        strokeWidth="12"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g stroke="#ffffff" strokeWidth="8">
        <circle cx="60" cy="330" r="16" className="fill-route-a" />
        <circle cx="150" cy="186" r="14" className="fill-route-a" />
        <circle cx="256" cy="120" r="14" className="fill-route-b" />
      </g>
      <circle cx="340" cy="322" r="22" fill="#ffffff" />
    </svg>
  )
}

function Start() {
  const t = useT()
  const navigate = useNavigate()
  const saved = useSavedRoute((s) => s.saved)
  return (
    <div className="flex h-full flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
      <Hero tall={saved !== null} />
      {/* On desktop the picture is the left half, as tall as the window. */}
      <div className="hidden lg:block lg:w-1/2 lg:shrink-0">
        <Hero tall={false} side />
      </div>
      <div className="flex flex-1 flex-col gap-6 px-4 py-6 lg:mx-auto lg:w-full lg:max-w-[480px] lg:justify-center lg:overflow-y-auto">
        <div className="flex flex-col gap-2">
          <div className="mb-2 flex items-center justify-between">
            <Brand size={28} />
            <LanguageSwitch />
          </div>
          <h1 className="text-large-title">{t('start.title')}</h1>
          {!saved && <p className="text-body text-ink-muted">{t('start.tagline')}</p>}
        </div>

        {!saved && (
          <ul className="flex flex-col gap-3">
            {STEPS.map(({ icon, title, text }) => (
              <li key={icon} className="flex items-center gap-4">
                <span className="grid size-tap shrink-0 place-items-center rounded-chip bg-surface">
                  <Icon name={icon} />
                </span>
                <div>
                  <div className="text-headline">{t(title)}</div>
                  <div className="text-callout text-ink-muted">{t(text)}</div>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto flex flex-col gap-2 lg:mt-4">
          {saved && (
            <section className="flex flex-col gap-2">
              <h2 className="text-footnote text-ink-muted">{t('start.lastRoute')}</h2>
              <Link
                to="/saved"
                className="flex min-h-16 items-center gap-3 rounded-card bg-surface p-3 text-left"
              >
                <RouteBadge letter={routeLetter(saved.index)} color={routeColor(saved.index)} />
                <span className="flex-1">
                  <span className="block text-headline">
                    {saved.cityName}, {saved.name}
                  </span>
                  <span className="block text-callout text-ink-muted">
                    {routeSummary(saved.route, t)}
                  </span>
                </span>
              </Link>
            </section>
          )}
          <Button onClick={() => navigate({ to: '/city' })}>
            {saved ? t('start.planNew') : t('start.plan')}
          </Button>
          <p className="text-center text-footnote text-ink-muted">{t('start.noAccount')}</p>
          <Link
            to="/sources"
            className="grid min-h-tap place-items-center text-footnote text-ink-muted underline"
          >
            {t('start.sources')}
          </Link>
        </div>
      </div>
    </div>
  )
}
