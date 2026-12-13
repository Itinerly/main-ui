import { create } from 'zustand'
import { byScore, type Plan, type Stop } from './model'

/**
 * What is in view is what its list is scrolled to, or the last one clicked there or on the map. It
 * lights up in both, and both move to it. Clicking it once more opens it. Never by hovering,
 * which would change it as the cursor crosses the map, and which a finger does not have.
 *
 * This is how it got there. `open` is the click that opens it.
 */
export type ViewedBy = 'scroll' | 'click' | 'open'

const DOUBLE_CLICK_MS = 400
let clickedAt = Number.NEGATIVE_INFINITY
const noteClick = (by: ViewedBy) => {
  clickedAt = by === 'click' ? performance.now() : Number.NEGATIVE_INFINITY
}

/** Whether a click now would be the second of a double one, which opens what the first picked. */
export const justClicked = () => performance.now() - clickedAt < DOUBLE_CLICK_MS

interface RouteInViewState {
  /** The plan `id` is a route of. Another plan's routes have the same ids. */
  plan: Plan | null
  /** Null at the top of the list, which is about all of them. */
  id: string | null
  by: ViewedBy
  view: (plan: Plan, id: string | null, by: ViewedBy) => void
}

/** The route in view in a list of them. Read it with `viewedRoute` or `litRoute`. */
export const useRouteInView = create<RouteInViewState>((set) => ({
  plan: null,
  id: null,
  by: 'scroll',
  view: (plan, id, by) => {
    noteClick(by)
    set({ plan, id, by })
  },
}))

/** The route in view, or null at the top of the list. */
export const viewedRoute = ({ plan, id }: RouteInViewState, of: Plan): string | null =>
  plan === of ? id : null

/** The route to light up: at the top of the list, the best one. */
export const litRoute = (state: RouteInViewState, of: Plan): string | null =>
  viewedRoute(state, of) ?? byScore(of.alternatives)[0]?.id ?? null

/** Tells a day's stops apart. A start and an end at one place share an id. */
export const stopKey = ({ kind, id }: Stop): string => (kind === 'place' ? id : kind)

interface StopInViewState {
  /** The `stopKey` of the stop, or null for the route as a whole. */
  key: string | null
  by: ViewedBy
  view: (key: string | null, by?: ViewedBy) => void
}

/** The stop in view on the open route. */
export const useStopInView = create<StopInViewState>((set) => ({
  key: null,
  by: 'scroll',
  view: (key, by = 'scroll') => {
    noteClick(by)
    set({ key, by })
  },
}))
