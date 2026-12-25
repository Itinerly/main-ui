import { createFileRoute, Navigate, useNavigate } from '@tanstack/react-router'
import { useCallback, useState } from 'react'
import { AreaMap, isInsideCity } from '@/features/area'
import { type City, cityBySlug, type StartPoint } from '@/features/city'
import { MapView } from '@/features/map'
import { placeName, usePois } from '@/features/places'
import { usePlanner } from '@/features/planner'
import { useT } from '@/shared/i18n'
import { Button, IconButton } from '@/shared/ui/button'
import { Chip } from '@/shared/ui/chip'
import { Alert } from '@/shared/ui/notice'

export const Route = createFileRoute('/plan/map')({ component: MapPage })

function MapPage() {
  const citySlug = usePlanner((s) => s.draft.citySlug)
  const city = cityBySlug(citySlug)
  if (!city) return <Navigate to="/city" replace />
  return <AreaStep city={city} />
}

/**
 * Screen 2 of the flow: the city's places on a map. The traveller sees what there is, puts the
 * start pin where the day begins, and goes on to say what they like. The solver takes one point
 * and the day ends back at it, so there is one pin, not two.
 */
function AreaStep({ city }: { city: City }) {
  const t = useT()
  const navigate = useNavigate()
  const { draft, update } = usePlanner()
  const pois = usePois(city)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const start = draft.startPoint
  const selected = pois?.find((p) => p.id === selectedId)
  const outside = start !== null && !isInsideCity(city, start)

  const setStart = useCallback((startPoint: StartPoint) => update({ startPoint }), [update])

  return (
    <div className="relative size-full">
      <MapView centre={city.centre}>
        <AreaMap
          pois={pois ?? []}
          start={start}
          selectedId={selectedId}
          onStart={setStart}
          onSelect={setSelectedId}
        />
      </MapView>

      <header className="absolute inset-x-0 top-0 flex items-center gap-3 px-4 pt-safe lg:left-[420px] lg:pt-4">
        <IconButton
          icon="back"
          label={t('common.back')}
          className="shadow-float"
          onClick={() => navigate({ to: '/city' })}
        />
        <span className="rounded-chip bg-bg px-4 py-2 text-headline shadow-float">
          {city.name}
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
              <p className="text-footnote text-ink-muted">
                {selected.categories
                  .map((c) => t.opt(`category.${c}`) ?? c.replaceAll('_', ' '))
                  .join(', ')}
              </p>
            </div>
            <Button
              variant="quiet"
              onClick={() =>
                setStart({
                  name: placeName(selected, t.lang),
                  lat: selected.location.lat,
                  lon: selected.location.lon,
                })
              }
            >
              {t('map.startHere')}
            </Button>
            <IconButton
              icon="close"
              label={t('common.close')}
              onClick={() => setSelectedId(null)}
            />
          </div>
        ) : (
          <>
            <p className="text-callout">
              <span className="text-headline">{t('map.startAndEnd')}</span>
              {start?.name ?? t('map.tapToSet')}
            </p>
            <p className="text-footnote text-ink-muted">{t('map.hint')}</p>
          </>
        )}
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0">
          {city.startPoints.map((point) => (
            <Chip
              key={point.name}
              className="shrink-0"
              pressed={start?.name === point.name}
              onClick={() => setStart(point)}
            >
              {point.name}
            </Chip>
          ))}
        </div>
        {outside && (
          <Alert title={t('map.tooFar.title')}>{t('map.tooFar.text', { city: city.name })}</Alert>
        )}
        <Button
          className="lg:mt-auto"
          disabled={!start || outside}
          onClick={() => navigate({ to: '/plan' })}
        >
          {t('map.plan')}
        </Button>
      </div>
    </div>
  )
}
