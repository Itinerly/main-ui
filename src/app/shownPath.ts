import { useRouterState } from '@tanstack/react-router'

/**
 * The path of the page on screen. The address changes a moment before its page does, so whatever
 * surrounds the page goes by this: it would otherwise change around the page being left.
 */
export function useShownPath(): string {
  return useRouterState({
    select: ({ matches, location }) => {
      const page = matches.at(-1)
      // At an address that is not a page only the root matches, whose own path is the start page's.
      const path = page && matches.length > 1 ? page.pathname : location.pathname
      return path === '/' ? path : path.replace(/\/$/, '')
    },
  })
}
