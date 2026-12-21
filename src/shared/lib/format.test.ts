import { describe, expect, test } from 'bun:test'
import { addMinutesToClock, formatDistance, formatMinutes } from './format'

describe('formatMinutes', () => {
  test('under an hour says "min", so that it never reads as metres', () => {
    expect(formatMinutes(6)).toBe('6 min')
    expect(formatMinutes(0)).toBe('0 min')
  })

  test('an hour and more spells both units', () => {
    expect(formatMinutes(60)).toBe('1 h')
    expect(formatMinutes(330)).toBe('5 h 30 min')
    expect(formatMinutes(94.6)).toBe('1 h 35 min')
  })
})

describe('formatDistance', () => {
  test('short ways are in metres, long ones in kilometres', () => {
    expect(formatDistance(450)).toBe('450 m')
    expect(formatDistance(1300)).toBe('1.3 km')
  })
})

describe('addMinutesToClock', () => {
  test('adds across the hour', () => {
    expect(addMinutesToClock('10:00', 90)).toBe('11:30')
  })

  test('stops at the end of the day', () => {
    expect(addMinutesToClock('22:00', 300)).toBe('23:59')
  })
})
