import { describe, expect, test } from 'bun:test'
import { progressOf } from './progress'
import { typicalSeconds } from './solveTimes'

describe('progressOf', () => {
  test('promises no time until this device has seen a solve', () => {
    expect(progressOf(10, null).secondsLeft).toBeNull()
    expect(progressOf(10, 40).secondsLeft).toBe(30)
  })

  test('says so when it takes longer than usual, instead of counting below zero', () => {
    expect(progressOf(50, 40)).toMatchObject({ late: true, secondsLeft: null })
  })

  test('always moves on and never looks finished', () => {
    const fractions = [0, 10, 39, 40, 60, 300].map((s) => progressOf(s, 40).fraction)
    expect(fractions).toEqual([...fractions].sort((a, b) => a - b))
    expect(Math.max(...fractions)).toBeLessThan(1)
  })
})

test('one slow solve does not spoil the estimate', () => {
  expect(typicalSeconds([20, 22, 180])).toBe(22)
  expect(typicalSeconds([])).toBeNull()
})
