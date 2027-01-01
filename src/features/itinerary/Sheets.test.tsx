import { describe, expect, test } from 'bun:test'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToStaticMarkup } from 'react-dom/server'
import { makePoi, makeRoute, makeSummary } from '../../../test/fixtures'
import { poiQuery } from '../places'
import { TimelineSheet } from './Sheets'

describe('TimelineSheet', () => {
  const client = new QueryClient()
  client.setQueryData(
    poiQuery('a').queryKey,
    makePoi('a', { categories: ['museum'], address: 'Main St 1' }),
  )
  const html = renderToStaticMarkup(
    <QueryClientProvider client={client}>
      <TimelineSheet
        route={makeRoute(['a', 'b'])}
        name="Most sights"
        index={0}
        timezone="Europe/Warsaw"
        startName="Poznań Główny station"
        endName="Old Market Square"
        must={[{ id: 'z', name: 'Citadel Park' }]}
        pois={[makeSummary('a', { categories: ['museum'] })]}
        openStop="a"
        onStop={() => {}}
        saved={false}
        onSave={() => {}}
      />
    </QueryClientProvider>,
  )

  test('shows the start and the end, with the walks to the first place and from the last', () => {
    expect(html).toContain('Poznań Główny station')
    expect(html).toContain('Leave at 10:00')
    expect(html).toContain('Old Market Square')
    expect(html).toContain('Back at 16:00')
    // One hop before each of the two places, and one after the last: three in all.
    expect(html.match(/10 min walk/g)).toHaveLength(3)
  })

  test('says what a stop is, and more about the one that is open', () => {
    expect(html).toContain('45 min')
    expect(html).toContain('museum')
    expect(html.match(/Main St 1/g)).toHaveLength(1)
  })

  test('names the places asked for that are not in the route', () => {
    expect(html).toContain('Did not fit: Citadel Park')
  })
})
