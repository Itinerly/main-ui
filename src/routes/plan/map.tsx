import { createFileRoute, Navigate, useNavigate } from '@tanstack/react-router'
import { useCallback, useState } from 'react'
import { AreaMap, isInsideCity } from '@/features/area'
import { type City, cityBySlug, type StartPoint } from '@/features/city'
import { MapView } from '@/features/map'
import { placeName, usePois } from '@/features/places'
import { usePlanner } from '@/features/planner'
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
 * Screen 2 of the flow: the city's places on a map. The traveller sees what there is, puts the
 * start pin where the day begins, and goes on to say what they like. The day ends back at the
 * start unless the traveller asks to finish elsewhere, which adds a second pin.
 */
function AreaStep({ city }: { city: City }) {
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
  const outside = start !== null && !isInsideCity(city, start)
  const endOutside = end !== null && !isInsideCity(city, end)

  const setStart = useCallback((startPoint: StartPoint) => update({ startPoint }), [update])
  const setEnd = useCallback((endPoint: StartPoint) => update({ endPoint }), [update])
  const setActive = active === 'end' ? setEnd : setStart

  const finishElsewhere = (elsewhere: boolean) => {
    if (!elsewhere) {
      update({ endPoint: null })
      setPlacing('start')
      return
    }
    // The new pin starts next to the start, ready to be moved.
    if (start)
      update({ endPoint: { name: 'Pin on the map', lat: start.lat + 0.004, lon: start.lon } })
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
          label="Back"
          className="shadow-float"
          onClick={() => navigate({ to: '/city' })}
        />
        <span className="rounded-chip bg-bg px-4 py-2 text-headline shadow-float">
          {city.name}
          <span className="text-footnote text-ink-muted">
            {pois ? ` · ${pois.length} places` : ' · loading places'}
          </span>
        </span>
      </header>

      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 rounded-t-sheet bg-bg px-4 pt-4 pb-safe shadow-float lg:inset-y-0 lg:right-auto lg:w-[420px] lg:overflow-y-auto lg:rounded-none lg:px-6 lg:pt-16">
        {selected ? (
          <div className="flex items-start gap-3">
            <div className="flex-1">
              <p className="text-headline">{placeName(selected)}</p>
              <p className="text-footnote text-ink-muted">
                {selected.categories.map((c) => c.replaceAll('_', ' ')).join(', ')}
              </p>
            </div>
            <Button
              variant="quiet"
              onClick={() =>
                setActive({
                  name: placeName(selected),
                  lat: selected.location.lat,
                  lon: selected.location.lon,
                })
              }
            >
              {active === 'end' ? 'End here' : 'Start here'}
            </Button>
            <IconButton icon="close" label="Close" onClick={() => setSelectedId(null)} />
          </div>
        ) : (
          <>
            <Segmented<'back' | 'elsewhere'>
              label="Where the day ends"
              value={end ? 'elsewhere' : 'back'}
              options={[
                { value: 'back', label: 'Back at start' },
                { value: 'elsewhere', label: 'Somewhere else' },
              ]}
              onChange={(value) => finishElsewhere(value === 'elsewhere')}
            />
            {end ? (
              <>
                <Segmented<'start' | 'end'>
                  label="Pin to move"
                  value={active}
                  options={[
                    { value: 'start', label: 'Start' },
                    { value: 'end', label: 'End' },
                  ]}
                  onChange={setPlacing}
                />
                <p className="text-callout">
                  <span className="text-headline">Start: </span>
                  {start?.name ?? 'tap the map to set it'}
                  <br />
                  <span className="text-headline">End: </span>
                  {end.name}
                </p>
              </>
            ) : (
              <p className="text-callout">
                <span className="text-headline">Start and end: </span>
                {start?.name ?? 'tap the map to set it'}
              </p>
            )}
            <p className="text-footnote text-ink-muted">
              Click or tap the map, or drag a pin, to move the {active} pin.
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
              {point.name}
            </Chip>
          ))}
        </div>
        {(outside || endOutside) && (
          <Alert title="Too far from the city">
            Routes are planned inside {city.name}. Move the pin closer to the centre.
          </Alert>
        )}
        <Button
          className="lg:mt-auto"
          disabled={!start || outside || endOutside}
          onClick={() => navigate({ to: '/plan' })}
        >
          {end ? 'Plan a route' : 'Plan a route from here'}
        </Button>
      </div>
    </div>
  )
}
