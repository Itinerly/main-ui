import { queryOptions, useSuspenseQuery } from '@tanstack/react-query'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { ApiError, type Area, getAreas } from '@/api'

/** Every city the app can plan in, from `GET /areas`. Never empty: having none is an error. */
export const areasQuery = queryOptions({
  queryKey: ['areas'],
  queryFn: async (): Promise<Area[]> => {
    const areas = await getAreas()
    if (areas.length === 0) {
      throw new ApiError({
        status: 503,
        title: 'No city is ready yet',
        detail: 'The server has no city prepared for planning.',
      })
    }
    return areas
  },
  staleTime: Number.POSITIVE_INFINITY,
})

interface AreaState {
  /** The slug of the city picked, or null before the list has loaded for the first time. */
  slug: string | null
  pick: (slug: string) => void
}

/**
 * The city being planned in, remembered across visits. Read from storage at startup
 * (`useAreaStore.persist.rehydrate()` in main.tsx), not on import. To change it, use the
 * planner's `switchArea`, which also drops what was set up for the old one.
 */
export const useAreaStore = create<AreaState>()(
  persist((set) => ({ slug: null, pick: (slug) => set({ slug }) }), {
    name: 'itinerly-area',
    skipHydration: true,
    partialize: ({ slug }) => ({ slug }),
  }),
)

const pickedFrom = (areas: Area[], slug: string | null): Area =>
  areas.find((area) => area.slug === slug) ?? (areas[0] as Area)

/** Once the list is known: the first city stands in for none, or for one no longer served. */
export function settleArea(areas: Area[]) {
  const { slug, pick } = useAreaStore.getState()
  const area = pickedFrom(areas, slug)
  if (area.slug !== slug) pick(area.slug)
}

/** The cities to choose from. The root route loads them before anything renders. */
export function useAreas(): Area[] {
  return useSuspenseQuery(areasQuery).data
}

/** The current city. */
export function useArea(): Area {
  const areas = useAreas()
  return pickedFrom(
    areas,
    useAreaStore((s) => s.slug),
  )
}
