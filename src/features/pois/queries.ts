import { useQuery } from '@tanstack/react-query'
import { getAreaPois } from '@/api'
import { useArea } from '@/features/area'
import { byPopularity } from './poi'

/**
 * Every place in the area, best known first. Loaded once per visit; places change far less often than that.
 * `enabled` is for pages that only sometimes need them.
 */
export function usePois(enabled = true) {
  const area = useArea()
  return useQuery({
    queryKey: ['pois', area.slug],
    queryFn: async () => byPopularity(await getAreaPois(area.slug)),
    enabled,
    staleTime: Number.POSITIVE_INFINITY,
  })
}
