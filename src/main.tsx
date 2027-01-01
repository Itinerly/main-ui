import { createRouter, RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Providers } from '@/app/Providers'
import { queryClient } from '@/app/queryClient'
import { useSavedRoute } from '@/features/itinerary'
import { setUpMapWorker } from '@/features/map'
import { useBuilt, usePlanner, useSolveTimes } from '@/features/planner'
import { setUpLanguage } from '@/shared/i18n'
import { routeTree } from './routeTree.gen'
import '@/styles/index.css'

// Startup work that has to happen before the first render. Modules do none on import.
setUpMapWorker()
setUpLanguage()
usePlanner.persist.rehydrate()
useBuilt.persist.rehydrate()
useSolveTimes.persist.rehydrate()
useSavedRoute.persist.rehydrate()

const router = createRouter({ routeTree, context: { queryClient }, defaultPreload: 'intent' })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

const root = document.getElementById('root')
if (!root) throw new Error('index.html has no #root element')

createRoot(root).render(
  <StrictMode>
    <Providers>
      <RouterProvider router={router} />
    </Providers>
  </StrictMode>,
)
