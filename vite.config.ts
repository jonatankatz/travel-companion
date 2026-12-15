import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Madrid & Toledo — Christmas Edition',
        short_name: 'מדריד 2026',
        description: 'מלווה טיול אישי',
        lang: 'he', dir: 'rtl',
        theme_color: '#173D34', background_color: '#F8F5EF', display: 'standalone', start_url: '/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          { urlPattern: ({ url }) => url.origin.includes('fonts.g'), handler: 'CacheFirst', options: { cacheName: 'fonts', expiration: { maxEntries: 30 } } },
          { urlPattern: ({ url }) => url.hostname.endsWith('basemaps.cartocdn.com') && url.searchParams.has('key'), handler: 'CacheFirst', options: { cacheName: 'tiles', expiration: { maxEntries: 800, maxAgeSeconds: 60 * 60 * 24 * 30 } } },
          { urlPattern: ({ url }) => url.hostname === 'api.open-meteo.com', handler: 'NetworkFirst', options: { cacheName: 'weather' } },
        ],
      },
    }),
  ],
  test: { environment: 'node' },
} as never);
