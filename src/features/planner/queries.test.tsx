import { afterEach, expect, spyOn, test } from 'bun:test'
import { act, cleanup, configure } from '@testing-library/react'
import { client } from '@/api/client'
import { renderInCity, search } from '../../../test/fixtures'
import { usePlanQuery } from './queries'

afterEach(() => {
  cleanup()
  configure({ reactStrictMode: false })
})

function Page() {
  return usePlanQuery(search).fetchStatus
}

test('a plan is asked for once, though StrictMode mounts its page twice', async () => {
  const post = spyOn(client, 'POST').mockImplementation((() => new Promise(() => {})) as never)
  configure({ reactStrictMode: true })
  try {
    renderInCity(<Page />)
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)))
    expect(post).toHaveBeenCalledTimes(1)
  } finally {
    post.mockRestore()
  }
})
