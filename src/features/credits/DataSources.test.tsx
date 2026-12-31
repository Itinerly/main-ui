import { afterEach, describe, expect, test } from 'bun:test'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { CITIES } from '@/features/city'
import { useLang } from '@/shared/i18n'
import { DataSources, timetableProviders } from './DataSources'
import { timetableDateQuery } from './timetables'

/** A page whose cache already holds what the backend answered for each city (`undefined`: not answered yet). */
function page(updated: string | null) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  for (const { slug } of CITIES) client.setQueryData(timetableDateQuery(slug).queryKey, updated)
  return (
    <QueryClientProvider client={client}>
      <DataSources />
    </QueryClientProvider>
  )
}

describe('DataSources', () => {
  afterEach(() => {
    cleanup()
    useLang.setState({ lang: 'en' })
  })

  test('names each provider of a city on offer, with the wording it asks for', () => {
    render(page('2026-12-31'))
    expect(screen.getByRole('link', { name: 'ZTP w Krakowie' })).toBeTruthy()
    expect(screen.getByText('Powered by TfL Open Data')).toBeTruthy()
    expect(screen.getAllByRole('link', { name: '© OpenStreetMap contributors' }).length).toBe(2)
  })

  test('does not list a provider whose city is not on offer', () => {
    const offline = CITIES.map((city) =>
      city.slug === 'barcelona' ? { ...city, available: false } : city,
    )
    expect(timetableProviders().some(({ provider }) => provider.name === 'TMB')).toBe(true)
    expect(timetableProviders(offline).some(({ provider }) => provider.name === 'TMB')).toBe(false)
  })

  test('reads in Polish', () => {
    useLang.setState({ lang: 'pl' })
    render(page('2026-12-31'))
    expect(screen.getByText('Rozkłady jazdy transportu publicznego')).toBeTruthy()
  })

  test('shows when the timetables were updated, for every city whose provider asks for it', async () => {
    render(page('2026-12-31'))
    const needing = timetableProviders().filter(({ provider }) => provider.needsUpdateDate)
    expect(needing.length).toBeGreaterThan(0)
    for (const { cities } of needing) {
      for (const city of cities) {
        expect(
          await screen.findByText(`${city.name}: timetables updated 31 December 2026`),
        ).toBeTruthy()
      }
    }
  })

  test('shows no date for a provider that does not ask for one', async () => {
    render(page('2026-12-31'))
    expect(await screen.findAllByText(/timetables updated/)).toHaveLength(
      timetableProviders()
        .filter(({ provider }) => provider.needsUpdateDate)
        .reduce((n, { cities }) => n + cities.length, 0),
    )
  })

  test('writes the date the way the language does', async () => {
    useLang.setState({ lang: 'pl' })
    render(page('2026-12-31'))
    expect(
      (await screen.findAllByText(/rozkłady zaktualizowano 31 grudnia 2026/)).length,
    ).toBeGreaterThan(0)
  })

  test('says so when the backend does not know the date', async () => {
    render(page(null))
    expect(
      (await screen.findAllByText(/timetables updated date unavailable/)).length,
    ).toBeGreaterThan(0)
  })
})
