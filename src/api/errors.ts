import type { Problem, ValidationProblem } from './types'

/**
 * One error shape for the whole app.
 *
 * The contract types every error the backend sends: its own as problem+json (`Problem`), and
 * FastAPI's request validation as `{detail: [{loc, msg}]}` (`ValidationProblem`). What the
 * contract cannot describe also ends up here: no answer at all (status 0), a proxy's HTML
 * 502/504, Starlette's plain-text 500. openapi-fetch hands those over as a string.
 */
export class ApiError extends Error {
  readonly status: number
  readonly title: string
  readonly detail?: string
  /** Field path (e.g. `start_time`) -> what is wrong with it. */
  readonly fieldErrors?: Record<string, string>

  constructor(init: {
    status: number
    title: string
    detail?: string
    fieldErrors?: Record<string, string>
    cause?: unknown
  }) {
    super(init.detail ? `${init.title}: ${init.detail}` : init.title, { cause: init.cause })
    this.name = 'ApiError'
    this.status = init.status
    this.title = init.title
    this.detail = init.detail
    this.fieldErrors = init.fieldErrors
  }

  /** Nobody answered in time: OTP was too slow for the backend, or a proxy gave up on both. */
  get isTimeout(): boolean {
    return this.status === 504
  }

  /** OTP (the trip planner engine) is down or too slow; the backend says 502 or 504. */
  get isEngineDown(): boolean {
    return this.status === 502 || this.status === 504
  }

  /** The request was understood, but nothing can be planned from it. No single field is wrong. */
  get isUnplannable(): boolean {
    return this.status === 422 && this.fieldErrors === undefined
  }
}

/** An error body: one of the contract's, or whatever text came instead of JSON. */
type ErrorBody = Problem | ValidationProblem | string | undefined

const DEFAULT_TITLES: Record<number, string> = {
  0: "Can't reach the server",
  404: 'Not found',
  422: 'Some of the request is not valid',
}

function titleFor(status: number): string {
  if (DEFAULT_TITLES[status]) return DEFAULT_TITLES[status]
  if (status >= 502) return 'The server is not responding'
  return status >= 500 ? 'The server had a problem' : 'Request failed'
}

function isValidation(body: Problem | ValidationProblem): body is ValidationProblem {
  return Array.isArray(body.detail)
}

/** `start_time` from `['body', 'start_time']`; nested fields joined with dots. */
function fieldErrorsOf({ detail = [] }: ValidationProblem): Record<string, string> {
  const fieldErrors: Record<string, string> = {}
  for (const { loc, msg } of detail) fieldErrors[loc.slice(1).join('.') || 'request'] = msg
  return fieldErrors
}

/** Turn an error response into an ApiError. */
export function toApiError(status: number, body: ErrorBody | null): ApiError {
  // Not JSON: a proxy's HTML page, a plain-text crash, or no body at all.
  if (typeof body !== 'object' || body === null) {
    const text = typeof body === 'string' && !body.trimStart().startsWith('<') ? body : undefined
    return new ApiError({ status, title: titleFor(status), detail: text || undefined })
  }
  if (isValidation(body)) {
    return new ApiError({ status, title: titleFor(status), fieldErrors: fieldErrorsOf(body) })
  }
  return new ApiError({
    status,
    // The backend's title is the HTTP status phrase. "Bad Gateway" tells a traveller nothing, so
    // server errors and the statuses people will see often get our wording.
    title: status >= 500 ? titleFor(status) : (DEFAULT_TITLES[status] ?? body.title),
    detail: body.detail,
  })
}

/** Await an openapi-fetch call: the data on success, an ApiError otherwise. */
export async function unwrap<
  R extends { data?: unknown; error?: ErrorBody | null; response: Response },
>(call: Promise<R>): Promise<NonNullable<R['data']>> {
  let result: R
  try {
    result = await call
  } catch (cause) {
    throw new ApiError({
      status: 0,
      title: titleFor(0),
      detail: 'Check your connection and try again.',
      cause,
    })
  }
  if (result.error !== undefined || !result.response.ok) {
    throw toApiError(result.response.status, result.error)
  }
  return result.data as NonNullable<R['data']>
}
