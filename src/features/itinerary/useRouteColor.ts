import { otherDayColor, routeColor, type Theme } from '@/shared/lib/colors'
import { useTheme } from '@/shared/lib/theme'
import type { Alternative } from './model'

/** The alternative's colour in the current theme. Fixed by solver order, not by sort order. */
export function useRouteColor(alternative: Pick<Alternative, 'number'>): string {
  return routeColor(alternative.number - 1, useTheme())
}

/** The colour of each day of an open route: the route's own for the open day, a grey for the rest. */
export function dayColors({ days, number }: Alternative, openDay: number, theme: Theme): string[] {
  const color = routeColor(number - 1, theme)
  return days.map((_, i) => (i === openDay ? color : otherDayColor(color, theme)))
}
