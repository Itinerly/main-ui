import { Link, useNavigate } from '@tanstack/react-router'
import { type City, pointName } from '@/features/city'
import { env } from '@/shared/config/env'
import { useT } from '@/shared/i18n'
import { addDays, todayIn } from '@/shared/lib/time'
import { Button, IconButton } from '@/shared/ui/button'
import { Chip } from '@/shared/ui/chip'
import { Icon, type IconName } from '@/shared/ui/icon'
import { Page } from '@/shared/ui/page'
import { Segmented } from '@/shared/ui/segmented'
import { useBuilt, useIsBuilt } from './built'
import { INTERESTS } from './interests'
import { canEndAfter, clampEnd, toRequest, visibleDraft } from './request'
import { type Travel, usePlanner } from './store'
import { tripLine } from './tripLine'
import { useBuild } from './useBuild'

/** The latest start that still leaves an hour before midnight. */
const LATEST_START = '22:59'

function TimeField({
  label,
  value,
  onChange,
  onDone,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  onDone: () => void
}) {
  return (
    <label className="flex min-w-0 flex-1 flex-col rounded-field border border-control-border px-3 py-2">
      <span className="text-footnote text-ink-muted">{label}</span>
      <input
        type="time"
        value={value}
        onChange={(e) => e.target.value && onChange(e.target.value)}
        onBlur={onDone}
        className="min-h-8 bg-transparent text-title text-ink"
      />
    </label>
  )
}

/** The start's or the end's row: where it is, and the way to the map to move it. */
function PointRow({ icon, label, name }: { icon: IconName; label: string; name: string }) {
  return (
    <Link to="/plan/map" className="flex min-h-14 items-center gap-3 px-3 py-1.5">
      <Icon name={icon} size={20} />
      <span className="min-w-0 flex-1">
        <span className="block text-footnote text-ink-muted">{label}</span>
        <span className="block truncate text-headline">{name}</span>
      </span>
      <Icon name="chevron" size={18} className="text-ink-muted" />
    </Link>
  )
}

/**
 * The trip's settings: the day, its hours, where it starts and ends, and how the traveller gets
 * around. With personalization on, what they like as well, and a places step after it.
 */
export function Preferences({ city }: { city: City }) {
  const t = useT()
  const navigate = useNavigate()
  const { draft, update, submitted, reopen } = usePlanner()
  const shownBefore = useIsBuilt(submitted)
  const built = useBuilt((s) => s.built).filter((b) => b.submitted.request.city === city.slug)
  const build = useBuild(city)
  const today = todayIn(city.timezone)
  const tomorrow = addDays(today, 1)
  /** "Fri 1": the weekday first in every language, which a single format would not keep. */
  const short = (date: string) => {
    const at = new Date(`${date}T00:00:00Z`)
    const weekday = new Intl.DateTimeFormat(t.lang, { weekday: 'short', timeZone: 'UTC' })
    return `${weekday.format(at)} ${at.getUTCDate()}`
  }
  const bothTimes = draft.startTime !== '' && draft.endTime !== ''
  const tooShort = bothTimes && clampEnd(draft.startTime, draft.endTime) !== draft.endTime
  const complete = toRequest(visibleDraft(draft), city) !== null

  return (
    <Page className="gap-4">
      <header className="flex items-center gap-3">
        <h1 className="flex-1 text-title">{t('trip.title')}</h1>
        {env.personalization && (
          <span className="text-footnote text-ink-muted">{t('prefs.step')}</span>
        )}
        <IconButton
          icon="close"
          label={t('common.close')}
          onClick={() =>
            shownBefore && submitted?.request.city === city.slug
              ? navigate({ to: '/routes', search: { route: 0 } })
              : navigate({ to: '/plan/explore' })
          }
        />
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

      <fieldset aria-label={t('prefs.day')} className="m-0 flex flex-wrap gap-2 border-0 p-0">
        <Chip pressed={draft.day === 'today'} onClick={() => update({ day: 'today' })}>
          {t('prefs.today')} · {short(today)}
        </Chip>
        <Chip pressed={draft.day === 'tomorrow'} onClick={() => update({ day: 'tomorrow' })}>
          {short(tomorrow)}
        </Chip>
        <Chip
          pressed={draft.day === 'date'}
          aria-label={t('trip.anotherDate')}
          onClick={() => update({ day: 'date' })}
        >
          <Icon name="calendar" size={20} />
        </Chip>
      </fieldset>
      {draft.day === 'date' && (
        <input
          type="date"
          aria-label={t('prefs.date')}
          min={today}
          value={draft.date}
          onChange={(e) => update({ date: e.target.value })}
          className="min-h-tap rounded-field border border-control-border bg-surface px-3 text-body"
        />
      )}

      <div className="flex gap-2.5">
        <TimeField
          label={t('trip.startTime')}
          value={draft.startTime}
          onChange={(startTime) => update({ startTime })}
          onDone={() => {
            if (!draft.startTime) return
            const startTime = canEndAfter(draft.startTime) ? draft.startTime : LATEST_START
            update({ startTime, ...(bothTimes && { endTime: clampEnd(startTime, draft.endTime) }) })
          }}
        />
        <TimeField
          label={t('trip.endTime')}
          value={draft.endTime}
          onChange={(endTime) => update({ endTime })}
          onDone={() => {
            if (bothTimes) update({ endTime: clampEnd(draft.startTime, draft.endTime) })
          }}
        />
      </div>
      {tooShort && <p className="text-footnote text-danger">{t('trip.tooShort')}</p>}

      <div className="divide-y divide-hairline rounded-card bg-surface">
        <PointRow
          icon="pin"
          label={t('common.start')}
          name={draft.startPoint ? pointName(draft.startPoint.name, t.lang) : t('trip.chooseOnMap')}
        />
        <PointRow
          icon="flag"
          label={t('common.end')}
          name={draft.endPoint ? pointName(draft.endPoint.name, t.lang) : t('trip.sameAsStart')}
        />
      </div>

      <Segmented<Travel>
        label={t('prefs.travelMode')}
        value={draft.travel}
        options={[
          { value: 'walking', label: t('prefs.walking') },
          { value: 'transit', label: t('prefs.transit') },
        ]}
        onChange={(travel) => update({ travel })}
      />

      <div className="mt-auto flex flex-col gap-2 lg:mt-4">
        {!complete && <p className="text-footnote text-ink-muted">{t('trip.choose')}</p>}
        {env.personalization ? (
          <Button disabled={!complete} onClick={() => navigate({ to: '/plan/places' })}>
            {t('prefs.next')}
          </Button>
        ) : (
          <Button
            disabled={!complete}
            onClick={() => {
              if (build()) navigate({ to: '/routes', search: { route: 0 } })
            }}
          >
            {t('trip.show')}
          </Button>
        )}
      </div>

      {built.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-headline">{t('trip.built')}</h2>
          {built.map((b) => (
            <button
              key={b.id}
              type="button"
              className="flex min-h-12 items-center gap-2.5 rounded-card bg-surface px-3 py-1 text-left"
              onClick={() => {
                reopen(b.submitted)
                navigate({ to: '/routes', search: { route: 0 } })
              }}
            >
              <span className="flex-1 text-footnote">{tripLine(b.submitted, city, t)}</span>
              <Icon name="chevron" size={18} className="text-ink-muted" />
            </button>
          ))}
        </section>
      )}
    </Page>
  )
}
