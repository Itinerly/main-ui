import { routeColor } from '@/shared/lib/colors'
import { useResolvedTheme } from '@/shared/lib/theme'
import type { Alternative } from './model'

/** The alternative's colour in the current theme. Fixed by solver order, not by sort order. */
export function useRouteColor(alternative: Pick<Alternative, 'number'>): string {
  return routeColor(alternative.number - 1, useResolvedTheme())
}
