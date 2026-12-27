import { expect, test } from 'bun:test'
import { translator } from '@/shared/i18n'
import { makePoi } from '../../../test/fixtures'
import { hoursOn } from './facts'

const t = translator('en')
const poi = makePoi('a', {
  opening_hours: {
    monday: [],
    tuesday: [
      { start: '10:00:00', end: '13:00:00' },
      { start: '14:00:00', end: '18:00:00' },
    ],
    wednesday: [{ start: '00:00:00', end: '23:59:59' }],
  },
})

test('opening hours are those of the day of the visit, in the city', () => {
  expect(hoursOn(poi, '2026-12-22T10:00:00+01:00', 'Europe/Warsaw', t)).toBe(
    '10:00–13:00, 14:00–18:00',
  )
  // Still Monday in UTC, already Tuesday in Warsaw.
  expect(hoursOn(poi, '2026-12-21T23:30:00Z', 'Europe/Warsaw', t)).toContain('10:00')
  expect(hoursOn(poi, '2026-12-21T10:00:00+01:00', 'Europe/Warsaw', t)).toBe('closed that day')
  expect(hoursOn(poi, '2026-12-23T10:00:00+01:00', 'Europe/Warsaw', t)).toBe('all day')
})

test('unknown hours are not called closed', () => {
  expect(hoursOn(makePoi('b'), '2026-12-22T10:00:00+01:00', 'Europe/Warsaw', t)).toBeNull()
})

test('a place open around the clock all week says nothing, as that may be only assumed', () => {
  const allDay = [{ start: '00:00:00', end: '23:59:59' }]
  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
  const park = makePoi('p', { opening_hours: Object.fromEntries(days.map((d) => [d, allDay])) })
  expect(hoursOn(park, '2026-12-22T10:00:00+01:00', 'Europe/Warsaw', t)).toBeNull()
})
