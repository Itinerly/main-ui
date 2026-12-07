/**
 * One error shape for the whole app.
 *
 * The backend answers failures in two shapes: its own errors as problem+json
 * (`{type, title, status, detail}`), and request validation from FastAPI as
 * `{detail: [{loc, msg}]}`. Neither is in the OpenAPI file yet, so both are read here.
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
  }) {
    super(init.detail ? `${init.title}: ${init.detail}` : init.title)
    this.name = 'ApiError'
    this.status = init.status
    this.title = init.title
    this.detail = init.detail
    this.fieldErrors = init.fieldErrors
  }

  /** OTP (the trip planner engine) is down or too slow; the backend says 502 or 504. */
  get isEngineDown(): boolean {
    return this.status === 502 || this.status === 504
  }
}

type Problem = { title?: unknown; detail?: unknown }
type ValidationItem = { loc?: unknown; msg?: unknown }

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

/** Turn any response body into an ApiError. */
export function toApiError(status: number, body: unknown): ApiError {
  if (body && typeof body === 'object') {
    const { detail } = body as { detail?: unknown }
    // FastAPI request validation: a list of field problems.
    if (Array.isArray(detail)) {
      const fieldErrors: Record<string, string> = {}
      for (const item of detail as ValidationItem[]) {
        const path = Array.isArray(item.loc) ? item.loc.slice(1).join('.') : ''
        if (typeof item.msg === 'string') fieldErrors[path || 'request'] = item.msg
      }
      return new ApiError({ status, title: titleFor(status), fieldErrors })
    }
    // problem+json from the backend's own errors.
    const problem = body as Problem
    return new ApiError({
      status,
      // Our wording for statuses people will see often; the backend's title otherwise.
      title:
        DEFAULT_TITLES[status] ??
        (typeof problem.title === 'string' ? problem.title : titleFor(status)),
      detail: typeof problem.detail === 'string' ? problem.detail : undefined,
    })
  }
  return new ApiError({
    status,
    title: titleFor(status),
    detail: typeof body === 'string' && body ? body : undefined,
  })
}

/** Await an openapi-fetch call: the data on success, an ApiError otherwise. */
export async function unwrap<R extends { data?: unknown; error?: unknown; response: Response }>(
  call: Promise<R>,
): Promise<NonNullable<R['data']>> {
  let result: R
  try {
    result = await call
  } catch (cause) {
    throw new ApiError({
      status: 0,
      title: titleFor(0),
      detail: cause instanceof Error ? cause.message : undefined,
    })
  }
  if (result.error !== undefined || !result.response.ok) {
    throw toApiError(result.response.status, result.error)
  }
  return result.data as NonNullable<R['data']>
}
