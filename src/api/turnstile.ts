import { env } from '@/shared/config/env'
import { ApiError } from './errors'

/**
 * Cloudflare Turnstile, which the backend asks for on the solver. A token is good for one
 * request, so every request gets a widget of its own. It stays out of sight unless Cloudflare
 * wants the visitor to click something.
 */

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
/** Long enough to tick a box, short enough not to leave a plan hanging for good. */
const TIMEOUT_MS = 2 * 60_000

type Turnstile = {
  render: (container: HTMLElement, options: Record<string, unknown>) => string | undefined
  execute: (container: HTMLElement) => void
  remove: (widgetId: string) => void
}

declare global {
  interface Window {
    turnstile?: Turnstile
  }
}

let loading: Promise<Turnstile> | null = null

function unreachable(): ApiError {
  return new ApiError({
    status: 0,
    title: "Can't reach the server",
    detail: 'Check your connection and try again.',
  })
}

function notVerified(): ApiError {
  // Offline reads as offline, so that a saved route can still be shown.
  if (!navigator.onLine) return unreachable()
  return new ApiError({
    status: 403,
    title: "Couldn't check that you're human",
    detail: 'Reload the page and try again.',
  })
}

function load(): Promise<Turnstile> {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  loading ??= new Promise<Turnstile>((resolve, reject) => {
    const script = document.createElement('script')
    const fail = () => {
      // Forget the failed attempt, so the next request tries again.
      loading = null
      script.remove()
      reject(unreachable())
    }
    script.src = SCRIPT_URL
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : fail())
    script.onerror = fail
    document.head.append(script)
  })
  return loading
}

/** A fresh token, or `undefined` when no site key is set (local development). */
export async function getTurnstileToken(
  signal?: AbortSignal,
  siteKey: string = env.turnstileSiteKey,
): Promise<string | undefined> {
  if (!siteKey) return undefined
  const turnstile = await load()
  signal?.throwIfAborted()

  const container = document.createElement('div')
  container.style.cssText =
    'position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:2147483647'
  document.body.append(container)

  let widgetId: string | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let abort: (() => void) | undefined
  try {
    return await new Promise<string>((resolve, reject) => {
      const fail = () => reject(notVerified())
      abort = () => reject(signal?.reason)
      signal?.addEventListener('abort', abort)
      timer = setTimeout(fail, TIMEOUT_MS)
      widgetId = turnstile.render(container, {
        sitekey: siteKey,
        execution: 'execute',
        appearance: 'interaction-only',
        retry: 'never',
        callback: resolve,
        'error-callback': fail,
        'timeout-callback': fail,
        'unsupported-callback': fail,
      })
      if (widgetId === undefined) fail()
      else turnstile.execute(container)
    })
  } finally {
    clearTimeout(timer)
    if (abort) signal?.removeEventListener('abort', abort)
    if (widgetId !== undefined) turnstile.remove(widgetId)
    container.remove()
  }
}
