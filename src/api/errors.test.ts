import { describe, expect, test } from 'bun:test'
import { ApiError, toApiError, unwrap } from './errors'

describe('toApiError', () => {
  test('reads problem+json from the backend', () => {
    const error = toApiError(404, {
      type: 'itinerly.not_found',
      title: 'City not supported',
      status: 404,
      detail: 'Only poznan is served',
    })
    expect(error.status).toBe(404)
    expect(error.detail).toBe('Only poznan is served')
  })

  test('uses the backend title for statuses without our own wording', () => {
    expect(toApiError(409, { title: 'Already exists' }).title).toBe('Already exists')
  })

  test('reads FastAPI validation errors into field errors', () => {
    const error = toApiError(422, {
      detail: [{ loc: ['body', 'start_time'], msg: 'Input should have timezone info' }],
    })
    expect(error.fieldErrors).toEqual({ start_time: 'Input should have timezone info' })
  })

  test('flags OTP being down', () => {
    expect(toApiError(502, { title: 'Bad gateway' }).isEngineDown).toBe(true)
    expect(toApiError(500, null).isEngineDown).toBe(false)
  })
})

describe('unwrap', () => {
  const ok = (status: number) => new Response(null, { status })

  test('returns data on success', async () => {
    expect(await unwrap(Promise.resolve({ data: [1, 2], response: ok(200) }))).toEqual([1, 2])
  })

  test('throws an ApiError for an error response', async () => {
    const call = Promise.resolve({ error: { title: 'x' }, response: ok(502) })
    await expect(unwrap(call)).rejects.toBeInstanceOf(ApiError)
  })

  test('turns a network failure into status 0', async () => {
    const error = await unwrap(Promise.reject(new TypeError('Failed to fetch'))).catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(0)
  })
})
