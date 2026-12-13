import { describe, expect, test } from 'bun:test'
import { formatMinutes } from './format'

describe('formatMinutes', () => {
  test('under an hour says "min", so that it never reads as metres', () => {
    expect(formatMinutes(6)).toBe('6 min')
    expect(formatMinutes(0)).toBe('0 min')
  })

  test('an hour and more stays short', () => {
    expect(formatMinutes(60)).toBe('1h')
    expect(formatMinutes(94.6)).toBe('1h 35m')
    expect(formatMinutes(59.7)).toBe('1h')
  })
})
