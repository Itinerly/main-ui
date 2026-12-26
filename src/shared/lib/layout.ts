import { useSyncExternalStore } from 'react'

/**
 * From this width the design is a desktop's: map pages keep their panel on the left, not at the
 * bottom. Keep it equal to Tailwind's `lg`, which the classes use.
 */
const DESKTOP_QUERY = '(min-width: 1024px)'

/** The width of the left panel on desktop. Keep it equal to the `lg:w-[420px]` classes. */
export const PANEL_PX = 420

const subscribe = (notify: () => void) => {
  const query = window.matchMedia?.(DESKTOP_QUERY)
  query?.addEventListener('change', notify)
  return () => query?.removeEventListener('change', notify)
}

/** Whether the screen is wide enough for the desktop layout. */
export function useDesktop(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia?.(DESKTOP_QUERY).matches ?? false)
}
