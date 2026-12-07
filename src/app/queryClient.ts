import { QueryClient } from '@tanstack/react-query'

/** The server cache. Shared by React (Providers) and the router (route loaders). */
export const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false } },
})
