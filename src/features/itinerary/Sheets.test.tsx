import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { makePoi, makeRoute } from '../../../test/fixtures'
import { TimelineSheet } from './Sheets'

describe('TimelineSheet', () => {
  const html = renderToStaticMarkup(
    <TimelineSheet
      route={makeRoute(['a', 'b'])}
      name="Most sights"
      index={0}
      timezone="Europe/Warsaw"
      startName="Poznań Główny station"
      endName="Old Market Square"
      must={[{ id: 'z', name: 'Citadel Park' }]}
      pois={[makePoi('a', { categories: ['museum'], address: 'Main St 1' })]}
      openStop="a"
      onStop={() => {}}
      saved={false}
      onSave={() => {}}
    />,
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
    expect(html).toContain('10:00–10:45 · 45 min · museum')
    expect(html.match(/Main St 1/g)).toHaveLength(1)
  })

  test('names the places asked for that are not in the route', () => {
    expect(html).toContain('Did not fit: Citadel Park')
  })
})
