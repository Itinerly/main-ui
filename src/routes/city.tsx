import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { type City, searchCities } from '@/features/city'
import { usePlanner } from '@/features/planner'
import { Brand } from '@/shared/ui/brand'
import { SearchField } from '@/shared/ui/field'
import { Icon } from '@/shared/ui/icon'

export const Route = createFileRoute('/city')({ component: CityPage })

function CityPage() {
  const navigate = useNavigate()
  const startTrip = usePlanner((s) => s.startTrip)
  const [query, setQuery] = useState('')
  const cities = searchCities(query)

  const pick = (city: City) => {
    startTrip(city)
    navigate({ to: '/plan/map' })
  }

  return (
    <div className="flex h-full flex-col gap-6 overflow-y-auto px-4 pt-safe pb-safe">
      <Brand size={24} />
      <h1 className="text-large-title">Where to next?</h1>
      <SearchField
        label="City"
        placeholder="Search for a city"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <section className="flex flex-col">
        <h2 className="text-footnote text-ink-muted">{query.trim() ? 'Cities' : 'Popular'}</h2>
        {cities.map((city) => (
          <button
            key={city.slug}
            type="button"
            disabled={!city.available}
            onClick={() => pick(city)}
            className="flex h-[60px] items-center gap-3 border-b border-hairline px-4 text-left disabled:opacity-50"
          >
            <Icon name="pin" />
            <span className="flex-1">
              <span className="block text-headline">{city.name}</span>
              <span className="block text-footnote text-ink-muted">
                {city.available ? city.country : `${city.country} · coming soon`}
              </span>
            </span>
          </button>
        ))}
        {cities.length === 0 && (
          <p className="py-4 text-callout text-ink-muted">No city has that name.</p>
        )}
      </section>
      <p className="mt-auto text-footnote text-ink-muted">
        No account. Your last trip is stored on this device. Map and routing providers still receive
        your requests.
      </p>
    </div>
  )
}
