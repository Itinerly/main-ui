import { describe, expect, test } from 'bun:test'
import { ApiError, toApiError, unwrap } from './errors'
import type { Problem } from './types'

const problem = (status: number, title: string, detail = 'Something specific'): Problem => ({
  type: 'itinerly.test',
  title,
  status,
  detail,
})

describe('toApiError', () => {
  test('reads problem+json from the backend', () => {
    const error = toApiError(404, problem(404, 'Not Found', 'Only poznan is served'))
    expect(error.status).toBe(404)
    expect(error.title).toBe('Not found')
    expect(error.detail).toBe('Only poznan is served')
  })

  test('uses the backend title for statuses without our own wording', () => {
    expect(toApiError(409, problem(409, 'Already exists')).title).toBe('Already exists')
  })

  test('never shows the status phrase of a server error', () => {
    expect(toApiError(502, problem(502, 'Bad Gateway')).title).toBe('The server is not responding')
    expect(toApiError(500, problem(500, 'Internal Server Error')).title).toBe(
      'The server had a problem',
    )
  })

  test('reads FastAPI validation errors into field errors', () => {
    const error = toApiError(422, {
      detail: [
        {
          type: 'timezone_aware',
          loc: ['body', 'start_time'],
          msg: 'Input should have timezone info',
        },
        { type: 'missing', loc: ['body', 'start', 'latitude'], msg: 'Field required' },
        { type: 'missing', loc: ['body'], msg: 'Field required' },
      ],
    })
    expect(error.title).toBe('Some of the request is not valid')
    expect(error.fieldErrors).toEqual({
      start_time: 'Input should have timezone info',
      'start.latitude': 'Field required',
      request: 'Field required',
    })
  })

  test('reads a 422 that is a problem, e.g. a must-visit place that cannot fit', () => {
    const error = toApiError(422, problem(422, 'Unprocessable Content', 'Cannot visit the castle'))
    expect(error.detail).toBe('Cannot visit the castle')
    expect(error.fieldErrors).toBeUndefined()
  })

  test('flags OTP being down', () => {
    expect(toApiError(502, problem(502, 'Bad Gateway')).isEngineDown).toBe(true)
    expect(toApiError(504, problem(504, 'Gateway Timeout')).isEngineDown).toBe(true)
    expect(toApiError(500, problem(500, 'Internal Server Error')).isEngineDown).toBe(false)
  })

  describe('answers the contract does not describe', () => {
    test("keeps Starlette's plain-text 500 as the detail", () => {
      const error = toApiError(500, 'Internal Server Error')
      expect(error.title).toBe('The server had a problem')
      expect(error.detail).toBe('Internal Server Error')
    })

    test("does not show a proxy's HTML page", () => {
      const error = toApiError(502, '<html><body><h1>502 Bad Gateway</h1></body></html>')
      expect(error.title).toBe('The server is not responding')
      expect(error.detail).toBeUndefined()
      expect(error.isEngineDown).toBe(true)
    })

    test('copes with no body at all', () => {
      expect(toApiError(500, undefined).title).toBe('The server had a problem')
      expect(toApiError(500, null).detail).toBeUndefined()
    })
  })
})

describe('unwrap', () => {
  const response = (status: number) => new Response(null, { status })

  test('returns data on success', async () => {
    expect(await unwrap(Promise.resolve({ data: [1, 2], response: response(200) }))).toEqual([1, 2])
  })

  test('throws an ApiError for an error response', async () => {
    const call = Promise.resolve({ error: problem(502, 'Bad Gateway'), response: response(502) })
    await expect(unwrap(call)).rejects.toBeInstanceOf(ApiError)
  })

  test('throws for an error status even without a body', async () => {
    const error = await unwrap(
      Promise.resolve({ error: undefined, response: response(503) }),
    ).catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(503)
  })

  test('turns a network failure into status 0', async () => {
    const error = await unwrap(Promise.reject(new TypeError('Failed to fetch'))).catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(0)
    expect(error.title).toBe("Can't reach the server")
  })
})
