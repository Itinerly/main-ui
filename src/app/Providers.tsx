import { QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { MapProvider } from 'react-map-gl/maplibre'
import { useApplyTheme } from '@/shared/lib/theme'
import { TooltipProvider } from '@/shared/ui/tooltip'
import { queryClient } from './queryClient'

function ThemeSync() {
  useApplyTheme()
  return null
}

/** App-wide context: server cache, map access from anywhere, tooltips, theme. */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <MapProvider>
        <TooltipProvider delayDuration={300}>
          <ThemeSync />
          {children}
        </TooltipProvider>
      </MapProvider>
    </QueryClientProvider>
  )
}
