import { useSyncExternalStore } from 'react'

/** Below Tailwind's `md`: the sidebar is a bottom sheet over the map. */
const PHONE_QUERY = '(max-width: 767px)'

export const isPhone = () => window.matchMedia(PHONE_QUERY).matches

function subscribe(onChange: () => void) {
  const query = window.matchMedia(PHONE_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

/** For what differs in behaviour. What only looks different uses `md:` and `max-md:`. */
export const useIsPhone = () => useSyncExternalStore(subscribe, isPhone)

const onResize = (onChange: () => void) => {
  window.addEventListener('resize', onChange)
  return () => window.removeEventListener('resize', onChange)
}

export const useWindowHeightPx = () => useSyncExternalStore(onResize, () => window.innerHeight)
