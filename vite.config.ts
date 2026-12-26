import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { mockApi } from './mock/api.ts'
import { pwa } from './pwa.config.ts'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backend = env.BACKEND_URL ?? 'http://localhost:8000'
  // `bun run dev:mock`: answer /api from recorded data, no backend needed.
  const mock = mode === 'mock'

  // A Vercel build has no dev proxy, so a relative /api would hit Vercel's own SPA rewrite and
  // answer every call with index.html (405 on POST). Fail the deploy instead of shipping that.
  if (process.env.VERCEL && !mock && !(env.VITE_API_URL ?? process.env.VITE_API_URL)) {
    throw new Error(
      'VITE_API_URL is not set for this Vercel build. Set it for this environment (Terraform: Itinerly/infra, vercel_project_environment_variable).',
    )
  }

  return {
    plugins: [
      // Must run before react(): it generates src/routeTree.gen.ts from src/routes.
      // Pages are not split off: they are a few kB, and the first visit to each would wait for it.
      tanstackRouter({ target: 'react', autoCodeSplitting: false }),
      react(),
      tailwindcss(),
      VitePWA(pwa),
      mock && mockApi(),
    ],
    // MapLibre's worker is an ES module.
    worker: { format: 'es' },
    // react-map-gl imports maplibre-gl lazily. Pre-bundle it up front so the dev server never
    // re-optimises mid-session and serves a stale copy.
    optimizeDeps: { include: ['maplibre-gl', 'react-map-gl/maplibre'] },
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    build: {
      // MapLibre alone is ~1 MB; keep it in its own long-cached chunk.
      chunkSizeWarningLimit: 1200,
      rolldownOptions: {
        output: { codeSplitting: { groups: [{ name: 'maplibre', test: /maplibre-gl/ }] } },
      },
    },
    server: {
      port: 5173,
      // The backend has no /api prefix, so strip ours on the way through.
      proxy: mock
        ? undefined
        : {
            '/api': {
              target: backend,
              changeOrigin: true,
              rewrite: (path) => path.replace(/^\/api/, ''),
            },
          },
    },
  }
})
