import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      workbox: {
        // 人体模型のデータは大きいので、初回に開いたときに保存し、以後は圏外でも使えるようにする
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/model/'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'body-model' },
          },
          // 種目の写真は、見たものから保存していく
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/exercises/'),
            handler: 'CacheFirst',
            options: { cacheName: 'exercise-photos', expiration: { maxEntries: 400 } },
          },
        ],
      },
      manifest: {
        name: 'anytimer',
        short_name: 'anytimer',
        description: 'すぐ記録できて、伸びが見えて、友人と競える筋トレ記録',
        lang: 'ja',
        display: 'standalone',
        start_url: '/',
        background_color: '#0e0e0f',
        theme_color: '#0e0e0f',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
