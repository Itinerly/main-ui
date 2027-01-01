import { expect, test } from 'bun:test'
import { translator } from '@/shared/i18n'
import { makePoi } from '../../../test/fixtures'
import { hoursOn, openNow, weekHours } from './facts'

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

test('a list says until when a place is open, or that it is closed now', () => {
  const at = (iso: string) => openNow(poi, 'Europe/Warsaw', t, new Date(iso))
  expect(at('2026-12-22T12:00:00+01:00')).toBe('open until 13:00')
  expect(at('2026-12-22T13:30:00+01:00')).toBe('closed now')
  expect(at('2026-12-21T12:00:00+01:00')).toBe('closed now')
  expect(openNow(makePoi('b'), 'Europe/Warsaw', t)).toBeNull()
})

test('the week starts on Monday and marks today', () => {
  const week = weekHours(poi, 'Europe/Warsaw', t, new Date('2026-12-22T12:00:00+01:00'))
  expect(week?.map((d) => d.day)[0]).toBe('Monday')
  expect(week?.find((d) => d.today)).toEqual({
    day: 'Tuesday',
    hours: '10:00–13:00, 14:00–18:00',
    today: true,
  })
  expect(week?.at(-1)?.day).toBe('Sunday')
  expect(weekHours(makePoi('b'), 'Europe/Warsaw', t)).toBeNull()
})
