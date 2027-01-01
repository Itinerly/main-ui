import { Marker } from 'react-map-gl/maplibre'
import { MapView } from '@/features/map'
import { useT } from '@/shared/i18n'
import { useDesktop } from '@/shared/lib/layout'
import { cn } from '@/shared/lib/utils'
import { type City, cityName } from './cities'

/** Which side of its dot each name is on, so that the Polish cities' names do not cover each other. */
const SIDES: Record<string, 'left' | 'below'> = {
  poznan: 'left',
  wroclaw: 'left',
  'greater-london': 'below',
}

/** From the dot's middle to the marker's anchor, for a name on that side. */
const ANCHORS = { left: 'right', below: 'top', right: 'left' } as const

/** Every city on one map; tapping one picks it. */
export function CityMap({
  cities,
  selected,
  onSelect,
}: {
  cities: City[]
  selected: string | undefined
  onSelect: (slug: string) => void
}) {
  const t = useT()
  const desktop = useDesktop()
  const lons = cities.map((city) => city.centre.lon)
  const lats = cities.map((city) => city.centre.lat)
  return (
    <MapView
      centre={{ lat: 50, lon: 10 }}
      bounds={[Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)]}
      padding={
        desktop
          ? { top: 140, right: 120, bottom: 80, left: 480 }
          : { top: 150, right: 70, bottom: 220, left: 60 }
      }
    >
      {cities.map((city) => {
        const side = SIDES[city.slug] ?? 'right'
        const on = city.slug === selected
        return (
          <Marker
            key={city.slug}
            longitude={city.centre.lon}
            latitude={city.centre.lat}
            anchor={ANCHORS[side]}
          >
            <button
              type="button"
              aria-pressed={on}
              onClick={() => onSelect(city.slug)}
              className={cn(
                'flex min-h-tap min-w-tap items-center justify-center gap-1',
                side === 'left' && '-mr-[10px] flex-row-reverse',
                side === 'right' && '-ml-[10px]',
                side === 'below' && '-mt-[22px] flex-col',
              )}
            >
              <span
                className={cn(
                  'shrink-0 rounded-chip border-[3px] border-bg bg-ink shadow-float',
                  on ? 'size-5' : 'size-3.5',
                )}
              />
              <span
                className={cn(
                  'rounded-chip px-2 text-footnote whitespace-nowrap shadow-float',
                  on ? 'bg-ink text-on-ink' : 'bg-bg text-ink',
                )}
              >
                {cityName(city, t.lang)}
              </span>
            </button>
          </Marker>
        )
      })}
    </MapView>
  )
}
