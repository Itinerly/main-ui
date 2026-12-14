import { afterEach, describe, expect, mock, test } from 'bun:test'
import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import type { Poi } from '@/api'
import { area, makePoi, renderInCity, search } from '../../../test/fixtures'
import { PlannerForm } from './PlannerForm'
import type { DaySettings } from './search'
import { usePlanner } from './store'

function renderForm({ searches = false, pois = [] as Poi[] } = {}) {
  const onNext = mock(() => {})
  usePlanner.getState().updateDraft({ date: search.date })
  renderInCity(<PlannerForm onNext={onNext} />, pois, { ...area, features: { searches } })
  return onNext
}

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const setTime = (name: 'Start time' | 'End time', value: string) =>
  fireEvent.change(screen.getByLabelText(name), { target: { value } })
const timeShown = (name: 'Start time' | 'End time') =>
  (screen.getByLabelText(name) as HTMLInputElement).value
const stored = () => usePlanner.getState().draft
const startTimes = () => stored().days?.map((d) => d.from)
/** As dragging a pin on the map does. */
const moveOnMap = (day: number, patch: Partial<DaySettings>) =>
  act(() => {
    const days = stored().days ?? search.days
    usePlanner.getState().updateDraft({
      days: days.map((d, i) => (i === day ? { ...d, ...patch } : d)),
    })
  })

afterEach(() => {
  cleanup()
  usePlanner.getState().resetDraft()
})

describe('PlannerForm', () => {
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
    moveOnMap(1, { lat: 52.41 })
    expect(screen.getByText('City centre Fri · Point on the map Sat')).toBeDefined()
  })

  const endPoint = (value: string) => screen.getByRole('button', { name: `End point ${value}` })
  const ends = () => stored().days?.map((d) => d.end)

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

    moveOnMap(0, { end: { lat: 52.41, lon: 16.95 } })
    expect(endPoint('52.4100, 16.9500')).toBeDefined()

    click('Remove the end point')
    noEndPoint()
    expect(ends()).toEqual([undefined])
    expect(usePlanner.getState().draftPoint).toBe('start')
  })

  test('an end added but not picked shows where the start is, also after it moves', () => {
    renderForm()
    addEnd()
    moveOnMap(0, { lat: 52.41 })
    expect(endPoint('52.4100, 16.9200')).toBeDefined()
    click('More days')
    moveOnMap(1, { lat: 52.42 })
    expect(endPoint('Varies')).toBeDefined()
    click('Sat 12 Dec')
    expect(endPoint('52.4200, 16.9200')).toBeDefined()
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
    moveOnMap(1, { end: { lat: 52.41, lon: 16.95 } })
    expect(screen.getByText('Start point Fri · Point on the map Sat')).toBeDefined()
    click('Fri 11 Dec')
    noEndPoint()
    click('Sat 12 Dec')
    expect(endPoint('52.4100, 16.9500')).toBeDefined()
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

  test('rules are switched on and off, and without transit the trip is walked', () => {
    renderForm()
    fireEvent.click(rule('Accessible', false))
    fireEvent.click(rule('Transit', true))
    expect(rule('Transit', false).textContent).toBe('Walking')
    expect(stored()).toMatchObject({ transit: false, wheelchair: true })
  })

  test('a kind set to never says how many places that leaves out', () => {
    usePlanner.getState().updateDraft({ interests: { museum: 'never' } })
    renderForm({
      pois: [makePoi('Museum'), makePoi('Beach', { categories: ['beach'] })],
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

  const mistake = (text: string) => screen.queryByText(text)

  test('a mistake on one day opens that day and explains it', () => {
    const onNext = renderForm()
    click('More days')
    click('Sat 12 Dec')
    setTime('End time', '09:00')
    click('All days')
    click('Next')
    expect(mistake('The day has to end after it starts')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Sat 12 Dec', pressed: true })).toBeDefined()
    expect(onNext).not.toHaveBeenCalled()
  })

  test('a mistake is pointed out once its field is left, until it is put right', () => {
    renderForm()
    setTime('End time', '09:00')
    expect(mistake('The day has to end after it starts')).toBeNull()
    fireEvent.blur(screen.getByLabelText('End time'))
    expect(mistake('The day has to end after it starts')).not.toBeNull()
    setTime('End time', '19:00')
    expect(mistake('The day has to end after it starts')).toBeNull()
  })

  test('a mistake in the closed advanced options opens them, at its field', () => {
    const onNext = renderForm()
    const places = () => screen.getByLabelText('Places to consider')
    click('Advanced options')
    fireEvent.change(places(), { target: { value: '' } })
    click('Advanced options')
    click('Next')
    expect(mistake('Enter how many places to consider')).not.toBeNull()
    expect(document.activeElement).toBe(places())
    expect(onNext).not.toHaveBeenCalled()
    fireEvent.change(places(), { target: { value: '30' } })
    click('Next')
    expect(onNext).toHaveBeenCalled()
  })
})
