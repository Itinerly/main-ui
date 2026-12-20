import { QueryClient } from '@tanstack/react-query'

/** The server cache. Shared by React (Providers) and the router (route loaders). */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      // Ask without a connection too: the service worker answers with what it has kept, and what it
      // has not fails at once instead of waiting.
      networkMode: 'always',
    },
  },
})
