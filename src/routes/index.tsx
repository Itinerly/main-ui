import { useQuery } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { CITIES, type City, CityIcon, citiesQuery, cityName, served } from '@/features/city'
import { routeLetter, routeSummary, useSavedRoute } from '@/features/itinerary'
import { usePlanner } from '@/features/planner'
import { type MessageKey, useT } from '@/shared/i18n'
import { routeColor } from '@/shared/lib/colors'
import { Brand } from '@/shared/ui/brand'
import { Icon, type IconName } from '@/shared/ui/icon'
import { LanguageSwitch } from '@/shared/ui/language-switch'
import { RouteBadge } from '@/shared/ui/route-badge'

export const Route = createFileRoute('/')({ component: Start })

const STEPS: { icon: IconName; title: MessageKey; text: MessageKey }[] = [
  { icon: 'pin', title: 'start.step1.title', text: 'start.step1.text' },
  { icon: 'sights', title: 'start.step2.title', text: 'start.step2.text' },
  { icon: 'walker', title: 'start.step3.title', text: 'start.step3.text' },
]

function Start() {
  const t = useT()
  const navigate = useNavigate()
  const saved = useSavedRoute((s) => s.saved)
  const startTrip = usePlanner((s) => s.startTrip)
  const { data: backend } = useQuery(citiesQuery)
  const cities = served(CITIES, backend).filter((city) => city.available)
  const count = { count: cities.length, n: t.opt(`number.${cities.length}`) ?? cities.length }

  const pick = (city: City) => {
    startTrip(city)
    navigate({ to: '/plan/explore' })
  }

  return (
    <div className="h-full overflow-y-auto bg-bg">
      <div className="mx-auto flex w-full max-w-[560px] flex-col px-4 pt-[max(0.25rem,env(safe-area-inset-top))] pb-safe lg:max-w-[1344px] lg:px-16">
        <header className="flex h-[52px] items-center justify-between">
          <Brand />
          <LanguageSwitch />
        </header>

        <div className="flex flex-col lg:grid lg:grid-cols-[minmax(0,540px)_minmax(0,1fr)] lg:gap-x-14 lg:pt-8">
          <div className="mt-4 flex flex-col gap-3 lg:col-start-1 lg:row-start-1">
            <h1 className="text-[36px] leading-10 font-bold tracking-[-0.025em] lg:text-[58px] lg:leading-[62px]">
              {t('start.title')}
            </h1>
            <p className="text-body text-ink-muted lg:text-[20px] lg:leading-[29px]">
              {t('start.tagline')}
            </p>
          </div>

          <figure className="relative mt-4 h-[300px] overflow-hidden rounded-sheet lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:h-[600px]">
            <img
              src="/london-walk.svg"
              alt={t('start.mapAlt')}
              className="size-full object-cover"
            />
            <figcaption className="absolute right-2 bottom-2 rounded-chip bg-bg/90 px-2 text-[11px] leading-4 text-ink-muted">
              {t('start.mapCredit')}
            </figcaption>
          </figure>

          <div className="flex flex-col lg:col-start-1 lg:row-start-2">
            <Link
              to="/city"
              className="mt-4 flex h-[52px] items-center justify-center rounded-chip bg-ink text-headline text-on-ink lg:mt-6 lg:w-[260px]"
            >
              {t('start.choose')}
            </Link>

            {saved && (
              <section className="mt-6 flex flex-col gap-2">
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

            <ul className="mt-7 flex flex-col gap-4 lg:mt-11">
              {STEPS.map(({ icon, title, text }) => (
                <li key={icon} className="flex items-start gap-3">
                  <span className="grid size-tap shrink-0 place-items-center rounded-xl bg-surface">
                    <Icon name={icon} size={22} />
                  </span>
                  <div>
                    <div className="text-headline">{t(title)}</div>
                    <div className="text-callout text-ink-muted">{t(text, count)}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <h2 className="mt-7 mb-3 text-title lg:mt-10">{t('start.where')}</h2>
        <ul className="grid grid-cols-2 gap-2 lg:grid-cols-[repeat(auto-fill,minmax(170px,1fr))]">
          {cities.map((city) => (
            <li key={city.slug}>
              <button
                type="button"
                onClick={() => pick(city)}
                className="flex h-full w-full items-center gap-2.5 rounded-card bg-surface p-3 text-left"
              >
                <CityIcon slug={city.slug} />
                <span className="min-w-0">
                  <span className="block text-headline">{cityName(city, t.lang)}</span>
                  {city.placeCount !== undefined && (
                    <span className="block text-footnote text-ink-muted">
                      {t('map.places', { count: city.placeCount })}
                    </span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>

        <footer className="mt-6 flex flex-col items-center">
          <p className="text-footnote text-ink-muted">{t('start.noAccount')}</p>
          <Link
            to="/sources"
            className="grid min-h-tap place-items-center text-footnote text-ink-muted underline"
          >
            {t('start.sources')}
          </Link>
        </footer>
      </div>
    </div>
  )
}
