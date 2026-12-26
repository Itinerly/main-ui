import { describe, expect, test } from 'bun:test'
import { addDays, formatClock, todayIn, zonedIso } from './time'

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

  test('today follows the city, not UTC', () => {
    expect(todayIn('Europe/Warsaw', instant)).toBe('2026-12-06')
  })

  test('days add up across months and daylight-saving switches', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-10-24', 2)).toBe('2026-10-26')
  })

  test('formatClock shows city time', () => {
    expect(formatClock('2026-12-05T09:30:00Z', 'Europe/Warsaw')).toBe('10:30')
  })
})
