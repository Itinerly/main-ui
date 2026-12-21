import { QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { MapProvider } from 'react-map-gl/maplibre'
import { queryClient } from './queryClient'

/** App-wide context: server cache, and map access from anywhere. */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <MapProvider>{children}</MapProvider>
    </QueryClientProvider>
  )
}
