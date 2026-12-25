import { useNavigate } from '@tanstack/react-router'
import type { City } from '@/features/city'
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

const STEP_MINUTES = 30

/** Screen 2 of the flow: what the traveller likes, when, from where, and how they get around. */
export function Preferences({ city }: { city: City }) {
  const navigate = useNavigate()
  const { draft, update } = usePlanner()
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
        <IconButton icon="back" label="Back" onClick={() => navigate({ to: '/plan/map' })} />
        <h1 className="flex-1 text-title">Your day in {city.name}</h1>
        <span className="text-footnote text-ink-muted">1 of 2</span>
      </header>

      <section className="flex flex-col gap-2">
        <h2 className="text-headline">What do you like?</h2>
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
              {label}
            </Chip>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-headline">When</h2>
        <Segmented<DayChoice>
          label="Day"
          value={draft.day}
          options={[
            { value: 'today', label: 'Today' },
            { value: 'tomorrow', label: 'Tomorrow' },
            { value: 'date', label: 'Pick date' },
          ]}
          onChange={(day) => update({ day, date: draft.date || today })}
        />
        {draft.day === 'date' && (
          <input
            type="date"
            aria-label="Date"
            min={today}
            value={draft.date || today}
            onChange={(e) => update({ date: e.target.value || today })}
            className="min-h-tap rounded-field border border-control-border bg-surface px-3 text-body"
          />
        )}
        <Stepper
          label="Start at"
          value={draft.startTime}
          onLess={() => setStart(-STEP_MINUTES)}
          onMore={() => setStart(STEP_MINUTES)}
          lessDisabled={draft.startTime === '00:00'}
          moreDisabled={!canEndAfter(addMinutesToClock(draft.startTime, STEP_MINUTES))}
        />
        <Stepper
          label="End at"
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
        <h2 className="text-headline">Getting around</h2>
        <Segmented<Travel>
          label="Travel mode"
          value={draft.travel}
          options={[
            { value: 'walking', label: 'Walking' },
            { value: 'transit', label: 'Transit' },
          ]}
          onChange={(travel) => update({ travel })}
        />
      </section>

      <div className="mt-auto lg:mt-4">
        <Button disabled={!draft.startPoint} onClick={() => navigate({ to: '/plan/places' })}>
          Next
        </Button>
      </div>
    </Page>
  )
}
