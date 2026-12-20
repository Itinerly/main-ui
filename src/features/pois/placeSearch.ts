import { useMemo } from 'react'
import { create } from 'zustand'
import type { Poi } from '@/api'
import { findByName } from './poi'

interface PlaceSearchState {
  /** Explore's search, as typed. */
  typed: string
  setTyped: (typed: string) => void
}

/** Shared by the Explore list and the map's places, so both show the same ones. */
export const usePlaceSearch = create<PlaceSearchState>()((set) => ({
  typed: '',
  setTyped: (typed) => set({ typed }),
}))

/** The places that fit Explore's search, in the order given: all of them while it is empty. */
export function useSearchedPois(pois: Poi[] | undefined): Poi[] {
  const typed = usePlaceSearch((s) => s.typed)
  return useMemo(() => {
    if (!pois) return []
    return typed.trim() ? findByName(pois, typed) : pois
  }, [pois, typed])
}
