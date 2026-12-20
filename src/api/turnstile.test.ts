import { afterEach, describe, expect, test } from 'bun:test'
import { getTurnstileToken } from './turnstile'

type Options = { callback: (token: string) => void; 'error-callback': () => void }

/** Stands in for Cloudflare's script: each challenge ends the way `answer` says. */
function fakeTurnstile(answer: (options: Options, n: number) => void) {
  const widgets: Options[] = []
  const removed: string[] = []
  window.turnstile = {
    render: (_, options) => `${widgets.push(options as unknown as Options)}`,
    execute: () => answer(widgets[widgets.length - 1] as Options, widgets.length),
    remove: (id) => void removed.push(id),
  }
  return { removed }
}

afterEach(() => {
  delete window.turnstile
})

describe('getTurnstileToken', () => {
  test('asks for nothing without a site key', async () => {
    expect(await getTurnstileToken(undefined, '')).toBeUndefined()
  })

  test('solves a new challenge for every request', async () => {
    const { removed } = fakeTurnstile((options, n) => options.callback(`token-${n}`))
    expect(await getTurnstileToken(undefined, 'key')).toBe('token-1')
    expect(await getTurnstileToken(undefined, 'key')).toBe('token-2')
    expect(removed).toEqual(['1', '2'])
  })

  test('says so when the visitor cannot be checked', async () => {
    fakeTurnstile((options) => options['error-callback']())
    await expect(getTurnstileToken(undefined, 'key')).rejects.toMatchObject({ status: 403 })
  })

  test('stops waiting when the plan is cancelled', async () => {
    const controller = new AbortController()
    const { removed } = fakeTurnstile(() => controller.abort())
    await expect(getTurnstileToken(controller.signal, 'key')).rejects.toMatchObject({
      name: 'AbortError',
    })
    expect(removed).toEqual(['1'])
  })
})
