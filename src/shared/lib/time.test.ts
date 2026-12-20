import { describe, expect, test } from 'bun:test'
import {
  addDays,
  formatClock,
  formatDay,
  formatDayRange,
  todayIn,
  weekdayIn,
  weekdayOf,
  zonedIso,
} from './time'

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

  test('days add up across months and daylight-saving switches', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-10-24', 2)).toBe('2026-10-26')
  })

  test('weekdayOf names the weekday of a calendar date', () => {
    expect(weekdayOf('2026-12-08')).toBe('tuesday')
  })

  test('formatDayRange names the month once, unless it changes', () => {
    expect(formatDayRange('2026-12-11', '2026-12-13')).toBe('Fri 11 – Sun 13 Dec')
    expect(formatDayRange('2026-12-31', '2027-01-01')).toBe('Thu 31 Dec – Fri 1 Jan')
  })

  test('formatClock shows city time', () => {
    expect(formatClock('2026-12-05T09:30:00Z', 'Europe/Warsaw')).toBe('10:30')
  })
})
