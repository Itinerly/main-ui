import { createFileRoute, Navigate, useNavigate } from '@tanstack/react-router'
import { useCallback, useState } from 'react'
import { AreaMap, isWithinArea, useCityArea } from '@/features/area'
import {
  type City,
  cityBySlug,
  cityName,
  PIN_NAME,
  pointName,
  type StartPoint,
} from '@/features/city'
import { MapView } from '@/features/map'
import { categoryNames, placeName, usePois } from '@/features/places'
import { usePlanner } from '@/features/planner'
import { useT } from '@/shared/i18n'
import { Button, IconButton } from '@/shared/ui/button'
import { Chip } from '@/shared/ui/chip'
import { Alert } from '@/shared/ui/notice'
import { Segmented } from '@/shared/ui/segmented'

export const Route = createFileRoute('/plan/map')({ component: MapPage })

function MapPage() {
  const citySlug = usePlanner((s) => s.draft.citySlug)
  const city = cityBySlug(citySlug)
  if (!city) return <Navigate to="/city" replace />
  return <AreaStep city={city} />
}

/**
 * The step after exploring: the traveller puts the start pin where the day begins, and goes on to
 * say what they like. The day ends back at the start unless the traveller asks to finish
 * elsewhere, which adds a second pin.
 */
function AreaStep({ city }: { city: City }) {
  const t = useT()
  const navigate = useNavigate()
  const { draft, update } = usePlanner()
  const pois = usePois(city)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const start = draft.startPoint
  const end = draft.endPoint
  // A tap on the map or a chip moves this pin; only 'end' once there is an end pin.
  const [placing, setPlacing] = useState<'start' | 'end'>('start')
  const active = end ? placing : 'start'
  const selected = pois?.find((p) => p.id === selectedId)
  const area = useCityArea(city)
  const outside = area !== undefined && start !== null && !isWithinArea(area, start)
  const endOutside = area !== undefined && end !== null && !isWithinArea(area, end)

  const setStart = useCallback((startPoint: StartPoint) => update({ startPoint }), [update])
  const setEnd = useCallback((endPoint: StartPoint) => update({ endPoint }), [update])
  const setActive = active === 'end' ? setEnd : setStart

  const startName = start ? pointName(start.name, t.lang) : t('map.tapToSet')

  const finishElsewhere = (elsewhere: boolean) => {
    if (!elsewhere) {
      update({ endPoint: null })
      setPlacing('start')
      return
    }
    // The new pin starts next to the start, ready to be moved.
    if (start) update({ endPoint: { name: PIN_NAME, lat: start.lat + 0.004, lon: start.lon } })
    setPlacing('end')
  }

  return (
    <div className="relative size-full">
      <MapView centre={city.centre}>
        <AreaMap
          pois={pois ?? []}
          start={start}
          end={end}
          placing={active}
          selectedId={selectedId}
          onStart={setStart}
          onEnd={setEnd}
          onSelect={setSelectedId}
        />
      </MapView>

      <header className="absolute inset-x-0 top-0 flex items-center gap-3 px-4 pt-safe lg:left-[420px] lg:pt-4">
        <IconButton
          icon="back"
          label={t('common.back')}
          className="shadow-float"
          onClick={() => navigate({ to: '/plan/explore' })}
        />
        <span className="rounded-chip bg-bg px-4 py-2 text-headline shadow-float">
          {cityName(city, t.lang)}
          <span className="text-footnote text-ink-muted">
            {` · ${pois ? t('map.places', { count: pois.length }) : t('map.loading')}`}
          </span>
        </span>
      </header>

      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 rounded-t-sheet bg-bg px-4 pt-4 pb-safe shadow-float lg:inset-y-0 lg:right-auto lg:w-[420px] lg:overflow-y-auto lg:rounded-none lg:px-6 lg:pt-16">
        {selected ? (
          <div className="flex items-start gap-3">
            <div className="flex-1">
              <p className="text-headline">{placeName(selected, t.lang)}</p>
              <p className="text-footnote text-ink-muted">{categoryNames(selected, t)}</p>
            </div>
            <Button
              variant="quiet"
              onClick={() =>
                setActive({
                  name: placeName(selected, t.lang),
                  lat: selected.location.lat,
                  lon: selected.location.lon,
                })
              }
            >
              {active === 'end' ? t('map.endHere') : t('map.startHere')}
            </Button>
            <IconButton
              icon="close"
              label={t('common.close')}
              onClick={() => setSelectedId(null)}
            />
          </div>
        ) : (
          <>
            <Segmented<'back' | 'elsewhere'>
              label={t('map.endsWhere')}
              value={end ? 'elsewhere' : 'back'}
              options={[
                { value: 'back', label: t('map.backAtStart') },
                { value: 'elsewhere', label: t('map.elsewhere') },
              ]}
              onChange={(value) => finishElsewhere(value === 'elsewhere')}
            />
            {end ? (
              <>
                <Segmented<'start' | 'end'>
                  label={t('map.pinToMove')}
                  value={active}
                  options={[
                    { value: 'start', label: t('common.start') },
                    { value: 'end', label: t('common.end') },
                  ]}
                  onChange={setPlacing}
                />
                <p className="text-callout">
                  <span className="text-headline">{t('map.startLabel')}</span>
                  {startName}
                  <br />
                  <span className="text-headline">{t('map.endLabel')}</span>
                  {pointName(end.name, t.lang)}
                </p>
              </>
            ) : (
              <p className="text-callout">
                <span className="text-headline">{t('map.startAndEnd')}</span>
                {startName}
              </p>
            )}
            <p className="text-footnote text-ink-muted">
              {t('map.hintPins', { pin: active === 'end' ? t('common.end') : t('common.start') })}
            </p>
          </>
        )}
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0">
          {city.startPoints.map((point) => (
            <Chip
              key={point.name}
              className="shrink-0"
              pressed={(active === 'end' ? end : start)?.name === point.name}
              onClick={() => setActive(point)}
            >
              {pointName(point.name, t.lang)}
            </Chip>
          ))}
        </div>
        {area && (outside || endOutside) && (
          <Alert title={t('map.tooFar.title')}>
            {t(outside ? 'map.tooFar.start' : 'map.tooFar.end', {
              city: cityName(city, t.lang),
              km: area.margin_m / 1000,
            })}
          </Alert>
        )}
        <Button
          className="lg:mt-auto"
          disabled={!start || outside || endOutside}
          onClick={() => navigate({ to: '/plan' })}
        >
          {end ? t('map.planRoute') : t('map.plan')}
        </Button>
      </div>
    </div>
  )
}
