import { describe, expect, test } from 'bun:test'
import { asTimeout } from './endpoints'
import { ApiError } from './errors'

const cutOff = new ApiError({ status: 0, title: "Can't reach the server" })

describe('asTimeout', () => {
  test('a connection cut after a long wait is a timeout', () => {
    expect(asTimeout(cutOff, 60_000, true)).toMatchObject({ status: 504, isTimeout: true })
  })

  test('one that fails at once, or on a device that is offline, is not', () => {
    expect(asTimeout(cutOff, 300, true)).toBe(cutOff)
    expect(asTimeout(cutOff, 60_000, false)).toBe(cutOff)
  })

  test("the backend's own answer stays as it is, however late", () => {
    const refused = new ApiError({ status: 422, title: 'No' })
    expect(asTimeout(refused, 60_000, true)).toBe(refused)
  })
})
