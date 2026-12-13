import { useQuery } from '@tanstack/react-query'
import { getAreaPois } from '@/api'
import { useArea } from '@/features/area'

/**
 * Every place in the area. Loaded once per visit; places change far less often than that.
 * `enabled` is for pages that only sometimes need them.
 */
export function usePois(enabled = true) {
  const area = useArea()
  return useQuery({
    queryKey: ['pois', area.slug],
    queryFn: () => getAreaPois(area.slug),
    enabled,
    staleTime: Number.POSITIVE_INFINITY,
  })
}
