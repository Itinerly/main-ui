import { useQuery } from '@tanstack/react-query'
import { getNearbyPois } from '@/api'
import { cityRadiusMeters, useCity } from '@/features/city'

/** Every place in the city. Loaded once per visit; places change far less often than that. */
export function usePois() {
  const city = useCity()
  return useQuery({
    queryKey: ['pois', city.slug],
    // The API has no "places in this city" call, so ask for a circle that covers it.
    queryFn: () =>
      getNearbyPois({
        lat: city.center.lat,
        lon: city.center.lon,
        radiusMeters: cityRadiusMeters(city),
      }),
    staleTime: Number.POSITIVE_INFINITY,
  })
}
