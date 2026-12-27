import { useNavigate } from '@tanstack/react-router'
import { type City, cityName } from '@/features/city'
import { usePois } from '@/features/places'
import { env } from '@/shared/config/env'
import { type T, useT } from '@/shared/i18n'
import { addMinutesToClock } from '@/shared/lib/format'
import { Button, IconButton } from '@/shared/ui/button'
import { Stepper } from '@/shared/ui/field'
import { Alert } from '@/shared/ui/notice'
import { Page } from '@/shared/ui/page'
import type { Problem } from './filter'
import { PlacePicker } from './PlacePicker'
import { clampEnd, clockMinutes, earliestEnd, LATEST_END } from './request'
import { usePlanner } from './store'

function whyText(problem: Problem, t: T): { title: string; text: string } {
  switch (problem.kind) {
    case 'must':
      return {
        title: t('places.mustFit.title'),
        text: t('places.mustFit.text', { count: problem.count, hours: problem.hoursNeeded }),
      }
    case 'avoid':
      return { title: t('places.avoid.title'), text: t('places.avoid.text') }
    case 'none':
      return { title: t('places.none.title'), text: t('places.none.text') }
  }
}

/**
 * Screen 3 of the flow: places that must be in the day and places that must not. The same screen
 * shows why no route was found (the design's error state), with the end time to change; without
 * personalization that is all it is for.
 */
export function PlacesStep({
  city,
  problem,
  onBuild,
}: {
  city: City
  problem?: Problem
  onBuild: () => void
}) {
  const t = useT()
  const navigate = useNavigate()
  const pois = usePois(city)
  const { draft, update } = usePlanner()
  const taken = [...draft.must, ...draft.avoid].map((p) => p.id)
  const why = problem && whyText(problem, t)
  const endAt = clampEnd(draft.startTime, draft.endTime)

  return (
    <Page>
      <header className="flex items-center gap-3">
        <IconButton
          icon="back"
          label={t('common.back')}
          onClick={() => navigate({ to: '/plan' })}
        />
        <h1 className="flex-1 text-title">
          {env.personalization
            ? t('places.title')
            : t('prefs.title', { city: cityName(city, t.lang) })}
        </h1>
        {env.personalization && (
          <span className="text-footnote text-ink-muted">{t('places.step')}</span>
        )}
      </header>

      {why && <Alert title={why.title}>{why.text}</Alert>}

      {env.personalization && (
        <>
          <PlacePicker
            label={t('common.mustInclude')}
            tone="must"
            pois={pois}
            picked={draft.must}
            taken={taken}
            onAdd={(place) => update({ must: [...draft.must, place] })}
            onRemove={(id) => update({ must: draft.must.filter((p) => p.id !== id) })}
          />
          <PlacePicker
            label={t('common.avoid')}
            tone="avoid"
            pois={pois}
            picked={draft.avoid}
            taken={taken}
            onAdd={(place) => update({ avoid: [...draft.avoid, place] })}
            onRemove={(id) => update({ avoid: draft.avoid.filter((p) => p.id !== id) })}
          />
        </>
      )}

      {problem && (
        <Stepper
          label={t('common.endAt')}
          value={endAt}
          onLess={() =>
            update({ endTime: clampEnd(draft.startTime, addMinutesToClock(endAt, -30)) })
          }
          onMore={() => update({ endTime: addMinutesToClock(endAt, 30) })}
          lessDisabled={clockMinutes(endAt) <= clockMinutes(earliestEnd(draft.startTime))}
          moreDisabled={endAt === LATEST_END}
        />
      )}

      <div className="mt-auto flex flex-col gap-3 lg:mt-4">
        {!problem && (
          <p className="text-center text-footnote text-ink-muted">{t('places.optional')}</p>
        )}
        <Button onClick={onBuild}>{t('places.build')}</Button>
      </div>
    </Page>
  )
}
