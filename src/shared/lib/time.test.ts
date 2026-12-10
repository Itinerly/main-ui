import { describe, expect, test } from 'bun:test'
import { formatClock, formatDay, todayIn, weekdayIn, zonedIso } from './time'

describe('zonedIso', () => {
  test('uses the winter offset in December', () => {
    expect(zonedIso('2026-12-05', '10:00', 'Europe/Warsaw')).toBe('2026-12-05T10:00:00+01:00')
  })

  test('uses the summer offset in July', () => {
    expect(zonedIso('2026-07-05', '10:00', 'Europe/Warsaw')).toBe('2026-07-05T10:00:00+02:00')
  })

  test('lands on the right side of the spring-forward switch', () => {
    expect(zonedIso('2026-03-29', '04:00', 'Europe/Warsaw')).toBe('2026-03-29T04:00:00+02:00')
  })

  test('handles zones west of UTC', () => {
    expect(zonedIso('2026-12-05', '10:00', 'America/New_York')).toBe('2026-12-05T10:00:00-05:00')
  })
})

describe('wall clock helpers', () => {
  const instant = new Date('2026-12-05T23:30:00Z') // already Sunday in Warsaw

  test('today and weekday follow the city, not UTC', () => {
    expect(todayIn('Europe/Warsaw', instant)).toBe('2026-12-06')
    expect(weekdayIn('Europe/Warsaw', instant)).toBe('sunday')
  })

  test('formatDay names a calendar date the same in every timezone', () => {
    expect(formatDay('2026-12-08')).toBe('Tue 8 Dec')
  })

  test('formatClock shows city time', () => {
    expect(formatClock('2026-12-05T09:30:00Z', 'Europe/Warsaw')).toBe('10:30')
  })
})
