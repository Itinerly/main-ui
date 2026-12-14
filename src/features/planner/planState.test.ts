import { describe, expect, test } from 'bun:test'
import { ApiError } from '@/api'
import { makeRoute } from '../../../test/fixtures'
import { planState } from './planState'

const withMust = { places: { castle: 'must' } } as const
const withoutMust = { places: { castle: 'never' } } as const
const answer = (...alternatives: ReturnType<typeof makeRoute>[]) => ({
  data: { alternatives, searches: [] },
  error: null,
})
const failure = (status: number, fieldErrors?: Record<string, string>) => ({
  data: undefined,
  error: new ApiError({ status, title: 'No', fieldErrors }),
})

describe('planState', () => {
  test('solves until there is an answer', () => {
    expect(planState(withMust, { data: undefined, error: null }).status).toBe('solving')
    expect(planState(withMust, answer(makeRoute(1, 20))).status).toBe('solved')
  })

  test('the must-visit places do not fit in both ways the backend says it', () => {
    expect(planState(withMust, answer())).toEqual({ status: 'misfit', misfit: 'time' })
    expect(planState(withMust, failure(422))).toEqual({ status: 'misfit', misfit: 'unreachable' })
  })

  test('nothing else is blamed on them', () => {
    expect(planState(withoutMust, answer()).status).toBe('solved')
    expect(planState(withoutMust, failure(422)).status).toBe('failed')
    expect(planState(withMust, failure(502)).status).toBe('failed')
    expect(planState(withMust, failure(422, { count: 'Too many' })).status).toBe('failed')
  })
})
