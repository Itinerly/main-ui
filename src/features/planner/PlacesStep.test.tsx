import { afterEach, describe, expect, mock, test } from 'bun:test'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { ExplorePanel } from '@/features/pois'
import { makePoi, search as oneDay, renderInCity } from '../../../test/fixtures'
import { PlaceActions } from './PlaceActions'
import { PlaceMark } from './PlaceMark'
import { PlacesStep } from './PlacesStep'
import { usePlacePicks } from './places'
import { ReplanBar } from './ReplanBar'
import type { PlanSearch } from './search'
import { usePlanner } from './store'

const access = (wheelchair: 'yes' | 'limited' | null) => ({
  attributes: { free_entry: null, wheelchair, good_for_children: null },
})
const stadium = makePoi('Enea Stadion', { categories: ['sports_venue'], ...access('yes') })
const castle = makePoi('Royal Castle', access('limited'))
const zoo = makePoi('New Zoo', { categories: ['wildlife'] })

const show = (children: ReactNode) => renderInCity(children, [stadium, castle, zoo])

const draft = () => usePlanner.getState().draft
const setDraft = (patch: Partial<PlanSearch>) => usePlanner.getState().updateDraft(patch)
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))

afterEach(() => {
  cleanup()
  usePlanner.getState().resetDraft()
  usePlanner.getState().clearPlan()
})

describe('PlacesStep', () => {
  const step = <PlacesStep onBack={() => {}} onPlan={() => {}} />
  const search = (value: string) =>
    fireEvent.change(screen.getByLabelText('Search places'), { target: { value } })
  const list = (name: string) => screen.getByRole('list', { name }).textContent
  const planButton = () => screen.getByRole('button', { name: /^Plan my/ }) as HTMLButtonElement

  test('a searched place goes to the list it was picked for, and the search starts over', () => {
    show(step)
    expect(screen.getAllByText('No places yet')).toHaveLength(2)
    search('castle')
    expect(screen.queryByRole('button', { name: 'Must visit: New Zoo' })).toBeNull()
    click('Must visit: Royal Castle')
    expect(list('Must visit')).toContain('Royal Castle')
    expect((screen.getByLabelText('Search places') as HTMLInputElement).value).toBe('')
    search('zoo')
    click('Never visit: New Zoo')
    expect(list('Never visit')).toContain('New Zoo')
    expect(draft().places).toEqual({ [castle.id]: 'must', [zoo.id]: 'never' })
  })

  test('a picked place can be searched again and moved to the other list', () => {
    setDraft({ places: { [castle.id]: 'must' } })
    show(step)
    search('castle')
    expect(
      screen.getByRole('button', { name: 'Must visit: Royal Castle', pressed: true }),
    ).toBeDefined()
    click('Never visit: Royal Castle')
    expect(draft().places).toEqual({ [castle.id]: 'never' })
  })

  test('says when no place has the typed name', () => {
    show(step)
    search('colosseum')
    expect(screen.getByRole('status').textContent).toBe('No place has that name.')
  })

  test('a place the preferences leave out can only be a never-visit, and says why', () => {
    setDraft({ interests: { wildlife: 'never' } })
    show(step)
    search('zoo')
    const must = screen.getByRole('button', { name: 'Must visit: New Zoo' }) as HTMLButtonElement
    expect(must.disabled).toBe(true)
    expect(screen.getByText('"Wildlife" is set to never')).toBeDefined()
  })

  test('picking is optional: the plan can be made right away', () => {
    const onPlan = mock((_: PlanSearch) => {})
    setDraft({ date: '2026-12-20', interests: { museum: 'love' } })
    show(<PlacesStep onBack={() => {}} onPlan={onPlan} />)
    expect(screen.getByText(/^Optional\./)).toBeDefined()
    click('Plan my day')
    expect(onPlan.mock.calls[0]?.[0]).toMatchObject({
      date: '2026-12-20',
      interests: { museum: 'love' },
      places: {},
    })
  })

  test('must-visit places that cannot be visited are explained, and hold the plan back', () => {
    setDraft({ places: { [castle.id]: 'must', 'osm:way:gone': 'must' }, wheelchair: true })
    show(step)
    expect(list('Must visit')).toContain('Wheelchair access is limited')
    expect(list('Must visit')).toContain('This place is no longer listed')
    expect(screen.getByRole('alert').textContent).toContain('2 must-visit places')
    expect(planButton().disabled).toBe(true)
    click('Remove Royal Castle')
    click('Remove Unknown place')
    expect(planButton().disabled).toBe(false)
  })

  test('settings the form would refuse go back to the form', () => {
    const onBack = mock(() => {})
    const onPlan = mock((_: PlanSearch) => {})
    setDraft({ date: '' })
    show(<PlacesStep onBack={onBack} onPlan={onPlan} />)
    click('Plan my day')
    expect(onBack).toHaveBeenCalled()
    expect(onPlan).not.toHaveBeenCalled()
  })
})

/** Explore's list, with its marks put together as its page does. */
function Explore() {
  const { places } = usePlacePicks().settings
  return (
    <ExplorePanel
      selectedId={null}
      onSelect={() => {}}
      rowMark={(place) => <PlaceMark pick={places[place.id]} />}
    />
  )
}

describe('picking a place on its card', () => {
  test("marks the place in Explore's list until it is taken back", () => {
    show(
      <>
        <Explore />
        <PlaceActions poi={stadium} />
      </>,
    )
    const row = () => within(screen.getByRole('button', { name: /Enea Stadion/ }))
    expect(screen.queryByRole('img')).toBeNull()
    click('Must visit')
    expect(row().getByRole('img', { name: 'Must visit' })).toBeDefined()
    click('Never visit')
    expect(row().getByRole('img', { name: 'Never visit' })).toBeDefined()
    click('Never visit')
    expect(screen.queryByRole('img')).toBeNull()
  })

  test('a place the rules leave out cannot be a must-visit, and says why', () => {
    setDraft({ wheelchair: true })
    show(<PlaceActions poi={zoo} />)
    expect((screen.getByRole('button', { name: 'Must visit' }) as HTMLButtonElement).disabled).toBe(
      true,
    )
    expect(screen.getByText(/Wheelchair access is not confirmed/)).toBeDefined()
  })

  test("on a plan's results it changes that plan, and planning again waits for a click", () => {
    const plan = { ...oneDay, date: '2027-01-05', wheelchair: true }
    // A half-edited form must not leak into the plan.
    setDraft({ date: '2027-03-01' })
    usePlanner.getState().showPlan(plan, null, null)
    const onReplan = mock((_: PlanSearch) => {})
    show(
      <>
        <PlaceActions poi={stadium} />
        <ReplanBar onReplan={onReplan} />
      </>,
    )
    expect(screen.queryByRole('button', { name: 'Plan again' })).toBeNull()
    click('Never visit')
    click('Plan again')
    expect(onReplan.mock.calls[0]?.[0]).toEqual({ ...plan, places: { [stadium.id]: 'never' } })
    click('Undo')
    expect(screen.queryByRole('button', { name: 'Plan again' })).toBeNull()
  })

  test('places picked on a plan come along when its settings are changed', () => {
    setDraft({ date: '2027-03-01' })
    usePlanner.getState().showPlan(oneDay, null, null)
    show(<PlaceActions poi={stadium} />)
    click('Must visit')
    act(() => usePlanner.getState().clearPlan())
    expect(draft()).toEqual({ ...oneDay, places: { [stadium.id]: 'must' } })
  })

  test('a plan opened by a link is as it came, until a place is picked on it', () => {
    // Only its places tell it apart from a form nobody has touched.
    const plan: PlanSearch = { ...oneDay, places: { [castle.id]: 'must' } }
    usePlanner.getState().showPlan(plan, null, null)
    const onReplan = mock((_: PlanSearch) => {})
    show(
      <>
        <Explore />
        <PlaceActions poi={stadium} />
        <ReplanBar onReplan={onReplan} />
      </>,
    )
    expect(screen.queryByRole('button', { name: 'Plan again' })).toBeNull()
    expect(screen.getByRole('img', { name: 'Must visit' })).toBeDefined()
    click('Never visit')
    click('Plan again')
    expect(onReplan.mock.calls[0]?.[0].places).toEqual({
      [castle.id]: 'must',
      [stadium.id]: 'never',
    })
  })
})
