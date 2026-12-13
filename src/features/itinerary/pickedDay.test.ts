import { describe, expect, test } from 'bun:test'
import { pickedDay } from './pickedDay'

describe('pickedDay', () => {
  test('is the day of the line that was clicked', () => {
    expect(pickedDay([2], [0, 2], 0)).toBe(2)
  })

  test('forgives a near miss, also right beside the open day', () => {
    expect(pickedDay([], [0, 1], 0)).toBe(1)
  })

  test('is none on the line of the open day, or away from every line', () => {
    expect(pickedDay([0, 1], [0, 1], 0)).toBeNull()
    expect(pickedDay([], [], 0)).toBeNull()
  })
})
