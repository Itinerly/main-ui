import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { Route } from '@/features/itinerary'
import type { Submitted } from './store'

/** Routes are big: only the latest sets are kept, over all cities. */
const KEPT = 10

/** A set of routes the traveller had built, with what was asked for. */
export interface Built {
  id: string
  submitted: Submitted
  routes: Route[]
}

/** The same request has the same routes; a plan made with fewer places will not do once some are asked for. */
export const planId = ({ request, must }: Submitted): string =>
  JSON.stringify([request, must.length > 0])

interface BuiltState {
  /** Newest first. */
  built: Built[]
  keep: (submitted: Submitted, routes: Route[]) => void
}

/**
 * Every route built lately, on this device, so that looking at one again never asks the solver.
 * Raise `version` when `Route` changes shape.
 */
export const useBuilt = create<BuiltState>()(
  persist(
    (set) => ({
      built: [],
      keep: (submitted, routes) => {
        const id = planId(submitted)
        set(({ built }) => ({
          built: [{ id, submitted, routes }, ...built.filter((b) => b.id !== id)].slice(0, KEPT),
        }))
      },
    }),
    {
      name: 'itinerly-built-routes',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
    },
  ),
)

/** Whether these routes are on the device, ready to be shown. */
export const useIsBuilt = (submitted: Submitted | null): boolean =>
  useBuilt((s) => submitted !== null && s.built.some((b) => b.id === planId(submitted)))
