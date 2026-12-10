import { queryOptions, useSuspenseQuery } from '@tanstack/react-query'
import { ApiError, type Area, getAreas } from '@/api'

/**
 * The area the app plans in, from `GET /areas`. The backend serves one area today, so the
 * first one is used; an area picker goes here once it serves more.
 */
export const areaQuery = queryOptions({
  queryKey: ['area'],
  queryFn: async (): Promise<Area> => {
    const [area] = await getAreas()
    if (!area) {
      throw new ApiError({
        status: 503,
        title: 'No city is ready yet',
        detail: 'The server has no city prepared for planning.',
      })
    }
    return area
  },
  staleTime: Number.POSITIVE_INFINITY,
})

/** The current area. The root route loads it before anything renders, so it never waits. */
export function useArea(): Area {
  return useSuspenseQuery(areaQuery).data
}
