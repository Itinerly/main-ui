import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { makeRoute } from '../../../test/fixtures'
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
      mustIds={[]}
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
})
