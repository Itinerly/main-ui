import { afterEach, describe, expect, mock, test } from 'bun:test'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { Area, Poi } from '@/api'
import { areasQuery } from '@/features/area'
import { PlannerForm } from './PlannerForm'
import { type DaySettings, defaultSearch } from './search'
import { usePlanner } from './store'

const area: Area = {
  slug: 'poznan',
  name: 'Poznań',
  country: 'Poland',
  timezone: 'Europe/Warsaw',
  center: { lat: 52.4, lon: 16.92 },
  bounds: { min_lon: 16.73, min_lat: 52.29, max_lon: 17.07, max_lat: 52.51 },
  features: { searches: false },
}

function renderForm({ searches = false, pois = [] as Poi[] } = {}) {
  const onNext = mock(() => {})
  const queryClient = new QueryClient()
  queryClient.setQueryData(areasQuery.queryKey, [{ ...area, features: { searches } }])
  queryClient.setQueryData(['pois', area.slug], pois)
  usePlanner.getState().updateDraft({ date: '2026-12-11' })
  render(
    <QueryClientProvider client={queryClient}>
      <PlannerForm onNext={onNext} />
    </QueryClientProvider>,
  )
  return onNext
}

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const setTime = (name: 'Start time' | 'End time', value: string) =>
  fireEvent.change(screen.getByLabelText(name), { target: { value } })
const timeShown = (name: 'Start time' | 'End time') =>
  (screen.getByLabelText(name) as HTMLInputElement).value
const startTimes = () => usePlanner.getState().draft.days?.map((d) => d.from)

afterEach(() => {
  cleanup()
  usePlanner.getState().resetDraft()
})

describe('PlannerForm', () => {
  test('a single day has no day switcher and no trip-wide tags', () => {
    renderForm()
    expect(screen.queryByRole('group', { name: 'Days' })).toBeNull()
    expect(screen.queryByText('Whole trip')).toBeNull()
    expect(screen.getByRole('button', { name: 'Next' })).toBeDefined()
  })

  test('more days bring a switcher with their dates, and up to 5 of them', () => {
    renderForm()
    click('More days')
    click('More days')
    expect(screen.getByRole('button', { name: 'All days', pressed: true })).toBeDefined()
    expect(screen.getByRole('button', { name: 'Sun 13 Dec' })).toBeDefined()
    click('More days')
    click('More days')
    expect((screen.getByRole('button', { name: 'More days' }) as HTMLButtonElement).disabled).toBe(
      true,
    )
  })

  test('a change on all days reaches every day, with nothing marked as different', () => {
    renderForm()
    click('More days')
    setTime('Start time', '09:00')
    expect(startTimes()).toEqual(['09:00', '09:00'])
    expect(screen.queryByText('Differs')).toBeNull()
  })

  test('a change on one day stays there, and is marked on every tab', () => {
    renderForm()
    click('More days')
    click('Sat 12 Dec')
    setTime('Start time', '12:00')
    expect(startTimes()).toEqual(['10:00', '12:00'])
    expect(screen.getAllByText('Differs')).toHaveLength(1)
    click('All days')
    expect(screen.getByText('10:00 Fri · 12:00 Sat')).toBeDefined()
    expect(timeShown('Start time')).toBe('')
    expect(timeShown('End time')).toBe('18:00')
  })

  test('a change on all days replaces what single days had', () => {
    renderForm()
    click('More days')
    click('Sat 12 Dec')
    setTime('Start time', '12:00')
    click('All days')
    setTime('Start time', '08:30')
    expect(startTimes()).toEqual(['08:30', '08:30'])
    expect(screen.queryByText('Differs')).toBeNull()
  })

  test('advanced options tag what is shared by the whole trip, but not the travel limit', () => {
    renderForm()
    click('More days')
    click('Advanced options')
    const row = (text: string) => screen.getByText(text).closest('div')?.textContent
    expect(row('Routes to compare')).toContain('Whole trip')
    expect(row('Places to consider')).toContain('Whole trip')
    expect(row('Max travel')).not.toContain('Whole trip')
  })

  test('a start moved on the map shows up in the form', () => {
    renderForm()
    click('More days')
    const days = usePlanner.getState().draft.days ?? []
    act(() =>
      usePlanner.getState().updateDraft({
        days: days.map((d, i) => (i === 1 ? { ...d, lat: 52.41 } : d)),
      }),
    )
    expect(screen.getByText('City centre Fri · Point on the map Sat')).toBeDefined()
  })

  const endPoint = (value: string) => screen.getByRole('button', { name: `End point ${value}` })
  const ends = () => usePlanner.getState().draft.days?.map((d) => d.end)

  const addEnd = () => click('Add an end point')
  const noEndPoint = () => {
    expect(screen.queryByRole('button', { name: /^End point/ })).toBeNull()
    expect(screen.getByRole('button', { name: 'Add an end point' })).toBeDefined()
  }

  test('the end point is hidden until it is added, and removing it ends at the start again', () => {
    renderForm()
    noEndPoint()
    addEnd()
    expect(screen.queryByRole('button', { name: 'Add an end point' })).toBeNull()
    expect(endPoint('City centre').getAttribute('aria-pressed')).toBe('true')
    expect(screen.getAllByText('Double-click the map to move it')).toHaveLength(1)
    expect(usePlanner.getState().draftPoint).toBe('end')

    const day = defaultSearch(area).days[0] as DaySettings
    act(() =>
      usePlanner.getState().updateDraft({ days: [{ ...day, end: { lat: 52.41, lon: 16.95 } }] }),
    )
    expect(endPoint('52.4100, 16.9500')).toBeDefined()

    click('Remove the end point')
    noEndPoint()
    expect(ends()).toEqual([undefined])
    expect(usePlanner.getState().draftPoint).toBe('start')
  })

  test('the start is highlighted as the active point only beside an end', () => {
    renderForm()
    const start = () => screen.getByRole('button', { name: 'Start point City centre' })
    const highlighted = () => start().parentElement?.classList.contains('border-link')
    expect(highlighted()).toBe(false)
    expect(start().getAttribute('aria-pressed')).toBeNull()
    addEnd()
    fireEvent.click(start())
    expect(highlighted()).toBe(true)
    expect(start().getAttribute('aria-pressed')).toBe('true')
    click('Remove the end point')
    expect(highlighted()).toBe(false)
  })

  test('an end added but not picked shows where the start is, also after it moves', () => {
    renderForm()
    addEnd()
    const day = defaultSearch(area).days[0] as DaySettings
    act(() => usePlanner.getState().updateDraft({ days: [{ ...day, lat: 52.41 }] }))
    expect(endPoint('52.4100, 16.9200')).toBeDefined()
    click('More days')
    const days = usePlanner.getState().draft.days ?? []
    act(() =>
      usePlanner.getState().updateDraft({
        days: days.map((d, i) => (i === 1 ? { ...d, lat: 52.42 } : d)),
      }),
    )
    expect(endPoint('Varies')).toBeDefined()
    click('Sat 12 Dec')
    expect(endPoint('52.4200, 16.9200')).toBeDefined()
  })

  test('an end that was added but never picked stays the start', async () => {
    const onNext = renderForm()
    addEnd()
    click('Next')
    await waitFor(() => expect(onNext).toHaveBeenCalled())
    expect(ends()?.[0]).toBeUndefined()
  })

  test('an added end stays while the start or another day is picked', () => {
    renderForm()
    click('More days')
    addEnd()
    click('Sat 12 Dec')
    expect(endPoint('City centre').getAttribute('aria-pressed')).toBe('false')
    expect(screen.getByText('Same as the start')).toBeDefined()
    click('Remove the end point')
    noEndPoint()
  })

  test('only a day with an end of its own shows it', () => {
    renderForm()
    click('More days')
    const days = usePlanner.getState().draft.days ?? []
    act(() =>
      usePlanner.getState().updateDraft({
        days: days.map((d, i) => (i === 1 ? { ...d, end: { lat: 52.41, lon: 16.95 } } : d)),
      }),
    )
    click('Fri 11 Dec')
    noEndPoint()
    click('Sat 12 Dec')
    expect(endPoint('52.4100, 16.9500')).toBeDefined()
  })

  test('an end on one day is marked as different', () => {
    renderForm()
    click('More days')
    const days = usePlanner.getState().draft.days ?? []
    act(() =>
      usePlanner.getState().updateDraft({
        days: days.map((d, i) => (i === 1 ? { ...d, end: { lat: 52.41, lon: 16.95 } } : d)),
      }),
    )
    expect(screen.getByText('Start point Fri · Point on the map Sat')).toBeDefined()
  })

  test('removing the day being edited goes back to all days', () => {
    renderForm()
    click('More days')
    click('More days')
    click('Sun 13 Dec')
    click('Fewer days')
    expect(screen.getByRole('button', { name: 'All days', pressed: true })).toBeDefined()
  })

  const rule = (name: string, pressed: boolean) => screen.getByRole('button', { name, pressed })
  const stored = () => usePlanner.getState().draft

  test('rules are switched on the form, and later edits keep them', () => {
    renderForm()
    fireEvent.click(rule('Transit', true))
    expect(rule('Transit', false).textContent).toBe('Walking')
    fireEvent.click(rule('Accessible', false))
    fireEvent.click(rule('Variety', false))
    fireEvent.click(rule('Variety', true))
    const switched = { transit: false, wheelchair: true, preferVariety: false }
    expect(stored()).toMatchObject(switched)
    setTime('Start time', '09:00')
    expect(stored()).toMatchObject(switched)
  })

  test('kinds of places are picked on the form, and later edits keep them', () => {
    renderForm()
    const museum = () => screen.getByRole('button', { name: /^Museum/ })
    fireEvent.click(museum())
    fireEvent.click(screen.getByRole('button', { name: /^Beach/ }))
    setTime('Start time', '09:00')
    expect(stored().interests).toEqual({ museum: 'love', beach: 'love' })
    for (let i = 0; i < 3; i++) fireEvent.click(museum())
    setTime('Start time', '09:30')
    expect(stored().interests).toEqual({ beach: 'love' })
  })

  test('a kind set to never says how many places that leaves out', () => {
    usePlanner.getState().updateDraft({ interests: { museum: 'never' } })
    renderForm({
      pois: [{ categories: ['museum', 'landmark'] }, { categories: ['beach'] }] as Poi[],
    })
    expect(screen.getByText(/^1 place left out/)).toBeDefined()
  })

  test('own interests are offered only where the area takes them', () => {
    renderForm()
    expect(screen.queryByLabelText('Something else?')).toBeNull()
  })

  test('own interests are added once, however they are typed, and Enter stays on the form', () => {
    const onNext = renderForm({ searches: true })
    const field = () => screen.getByLabelText('Something else?')
    const type = (value: string) => fireEvent.change(field(), { target: { value } })
    type('  street   art ')
    // False when the key's own action, submitting the form, was prevented.
    expect(fireEvent.keyDown(field(), { key: 'Enter' })).toBe(false)
    expect(stored().searches).toEqual(['street art'])
    type('Street Art')
    click('Add interest')
    expect(screen.getByText('You have already added this')).toBeDefined()
    type('a')
    click('Add interest')
    expect(screen.getByText('Use at least 2 characters')).toBeDefined()
    click('Remove street art')
    expect(stored().searches).toEqual([])
    expect(onNext).not.toHaveBeenCalled()
  })

  test('Reset clears the preferences too', () => {
    renderForm()
    fireEvent.click(rule('Accessible', false))
    fireEvent.click(screen.getByRole('button', { name: /^Museum/ }))
    click('Reset')
    expect(rule('Accessible', false)).toBeDefined()
    expect(screen.getByRole('button', { name: /^Museum, neutral/ })).toBeDefined()
  })

  test('a mistake on one day opens that day and explains it', async () => {
    const onNext = renderForm()
    click('More days')
    click('Sat 12 Dec')
    setTime('End time', '09:00')
    click('All days')
    click('Next')
    expect(await screen.findByText('The day has to end after it starts')).toBeDefined()
    expect(screen.getByRole('button', { name: 'Sat 12 Dec', pressed: true })).toBeDefined()
    expect(onNext).not.toHaveBeenCalled()
  })
})
