import { useNavigate } from '@tanstack/react-router'
import { type City, cityName } from '@/features/city'
import { env } from '@/shared/config/env'
import { useT } from '@/shared/i18n'
import { addMinutesToClock } from '@/shared/lib/format'
import { todayIn } from '@/shared/lib/time'
import { Button, IconButton } from '@/shared/ui/button'
import { Chip } from '@/shared/ui/chip'
import { Stepper } from '@/shared/ui/field'
import { Page } from '@/shared/ui/page'
import { Segmented } from '@/shared/ui/segmented'
import { INTERESTS } from './interests'
import { canEndAfter, clampEnd, clockMinutes, earliestEnd, LATEST_END } from './request'
import { StartPointField } from './StartPointField'
import { type DayChoice, type Travel, usePlanner } from './store'
import { useBuild } from './useBuild'

const STEP_MINUTES = 30

/**
 * Screen 2 of the flow: what the traveller likes, when, from where, and how they get around. Without
 * personalization there are no likes and no places step after it, so it builds the routes itself.
 */
export function Preferences({ city }: { city: City }) {
  const t = useT()
  const navigate = useNavigate()
  const { draft, update } = usePlanner()
  const build = useBuild(city)
  const today = todayIn(city.timezone)
  const endAt = clampEnd(draft.startTime, draft.endTime)

  const setStart = (minutes: number) => {
    const startTime = addMinutesToClock(draft.startTime, minutes)
    // The end stays where the traveller put it, unless the new start has overtaken it.
    update({ startTime, endTime: clampEnd(startTime, draft.endTime) })
  }

  return (
    <Page>
      <header className="flex items-center gap-3">
        <IconButton
          icon="back"
          label={t('common.back')}
          onClick={() => navigate({ to: '/plan/map' })}
        />
        <h1 className="flex-1 text-title">{t('prefs.title', { city: cityName(city, t.lang) })}</h1>
        {env.personalization && (
          <span className="text-footnote text-ink-muted">{t('prefs.step')}</span>
        )}
      </header>

      {env.personalization && (
        <section className="flex flex-col gap-2">
          <h2 className="text-headline">{t('prefs.likes')}</h2>
          <div className="flex flex-wrap gap-2">
            {INTERESTS.map(({ id, label }) => (
              <Chip
                key={id}
                pressed={draft.interests.includes(id)}
                onClick={() =>
                  update({
                    interests: draft.interests.includes(id)
                      ? draft.interests.filter((i) => i !== id)
                      : [...draft.interests, id],
                  })
                }
              >
                {t(label)}
              </Chip>
            ))}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="text-headline">{t('prefs.when')}</h2>
        <Segmented<DayChoice>
          label={t('prefs.day')}
          value={draft.day}
          options={[
            { value: 'today', label: t('prefs.today') },
            { value: 'tomorrow', label: t('prefs.tomorrow') },
            { value: 'date', label: t('prefs.pickDate') },
          ]}
          onChange={(day) => update({ day, date: draft.date || today })}
        />
        {draft.day === 'date' && (
          <input
            type="date"
            aria-label={t('prefs.date')}
            min={today}
            value={draft.date || today}
            onChange={(e) => update({ date: e.target.value || today })}
            className="min-h-tap rounded-field border border-control-border bg-surface px-3 text-body"
          />
        )}
        <Stepper
          label={t('common.startAt')}
          value={draft.startTime}
          onLess={() => setStart(-STEP_MINUTES)}
          onMore={() => setStart(STEP_MINUTES)}
          lessDisabled={draft.startTime === '00:00'}
          moreDisabled={!canEndAfter(addMinutesToClock(draft.startTime, STEP_MINUTES))}
        />
        <Stepper
          label={t('common.endAt')}
          value={endAt}
          onLess={() =>
            update({ endTime: clampEnd(draft.startTime, addMinutesToClock(endAt, -STEP_MINUTES)) })
          }
          onMore={() => update({ endTime: addMinutesToClock(endAt, STEP_MINUTES) })}
          lessDisabled={clockMinutes(endAt) <= clockMinutes(earliestEnd(draft.startTime))}
          moreDisabled={endAt === LATEST_END}
        />
      </section>

      <StartPointField
        city={city}
        value={draft.startPoint}
        ends={draft.endPoint !== null}
        onChange={(startPoint) => update({ startPoint })}
      />

      <section className="flex flex-col gap-2">
        <h2 className="text-headline">{t('prefs.getAround')}</h2>
        <Segmented<Travel>
          label={t('prefs.travelMode')}
          value={draft.travel}
          options={[
            { value: 'walking', label: t('prefs.walking') },
            { value: 'transit', label: t('prefs.transit') },
          ]}
          onChange={(travel) => update({ travel })}
        />
      </section>

      <div className="mt-auto lg:mt-4">
        {env.personalization ? (
          <Button disabled={!draft.startPoint} onClick={() => navigate({ to: '/plan/places' })}>
            {t('prefs.next')}
          </Button>
        ) : (
          <Button
            disabled={!draft.startPoint}
            onClick={() => {
              if (build()) navigate({ to: '/routes', search: { route: 0 } })
            }}
          >
            {t('places.build')}
          </Button>
        )}
      </div>
    </Page>
  )
}
