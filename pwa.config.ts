import type { VitePWAOptions } from 'vite-plugin-pwa'

/** The app's background in the light theme, behind its first paint. */
const BACKGROUND = '#ffffff'

const DAY_SECONDS = 24 * 60 * 60

/**
 * What makes the app installable (the manifest) and lets it work without a connection (the service
 * worker). Only a build has them: a worker in the dev server would serve yesterday's code.
 *
 * The worker keeps these: the app's own files, all of them, when it installs; the cities, their
 * places and the details of the places opened, as last answered; and the map, as far as it was seen. Solved plans are not its
 * business: they are POSTs, and the saved route is already in `localStorage`.
 */
export const pwa: Partial<VitePWAOptions> = {
  injectRegister: 'script-defer',
  manifest: {
    id: '/',
    name: 'Itinerly',
    short_name: 'Itinerly',
    description: 'Plan a day in a city, compare routes on the map, and follow yours stop by stop.',
    lang: 'en',
    start_url: '/',
    display: 'standalone',
    theme_color: BACKGROUND,
    background_color: BACKGROUND,
    categories: ['travel', 'navigation'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      {
        src: '/icons/maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  },
  // The system keeps the icons itself once the app is installed.
  includeManifestIcons: false,
  workbox: {
    globPatterns: ['**/*.{html,js,css,woff2,svg}'],
    // A new version takes over in the background, and whoever opens the app next gets it. An open
    // page is never reloaded, as that could drop a form or a plan being solved. It goes on safely:
    // all its code was loaded at the start, as the pages are not split into files of their own.
    skipWaiting: true,
    clientsClaim: true,
    navigateFallbackDenylist: [/^\/api\//],
    runtimeCaching: [
      {
        // The cities and their places: fresh whenever the backend answers in time.
        urlPattern: /^https?:\/\/[^?]+\/cities(\/[^/?]+\/pois)?(\?|$)/,
        handler: 'NetworkFirst',
        options: { cacheName: 'lists', networkTimeoutSeconds: 4 },
      },
      {
        // The places that were opened, so that they still open without a connection.
        urlPattern: /^https?:\/\/[^?]+\/pois\/[^/?]+(\?|$)/,
        handler: 'NetworkFirst',
        options: {
          cacheName: 'places',
          networkTimeoutSeconds: 4,
          expiration: { maxEntries: 300 },
        },
      },
      {
        // The map is all the app gets from anywhere else. It is drawn from what is kept, and
        // refreshed for the next time.
        // Turnstile's script must not be served from a copy: Cloudflare changes it in place.
        // Google's terms do not let its photos and ratings be kept.
        urlPattern: ({ sameOrigin, url }) =>
          !sameOrigin &&
          url.origin !== 'https://challenges.cloudflare.com' &&
          !/\.(google|googleapis|gstatic|googleusercontent|ggpht)\.com$/.test(url.hostname),
        handler: 'StaleWhileRevalidate',
        options: {
          cacheName: 'map',
          expiration: {
            maxEntries: 1000,
            maxAgeSeconds: 60 * DAY_SECONDS,
            purgeOnQuotaError: true,
          },
          plugins: [
            {
              // Tile addresses carry the date the map was built. Without it, tiles saved before a
              // new build can still be found after it.
              cacheKeyWillBeUsed: async ({ request }) =>
                request.url.replace(/\/\d{8}_\d{6}_\w+\//, '/'),
            },
          ],
        },
      },
    ],
  },
}
