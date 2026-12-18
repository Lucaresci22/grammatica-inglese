import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// BASE_PATH permette di pubblicare l'app in una sottocartella (es. GitHub Pages: /nome-repo/).
const base = process.env.BASE_PATH ?? '/'

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icons/apple-touch-icon.png', 'icons/favicon.svg'],
      manifest: {
        name: 'Grammatica Inglese A1-C1',
        short_name: 'Grammatica',
        description: 'Corso completo di grammatica inglese per italiani, dal livello A1 al C1.',
        lang: 'it',
        display: 'standalone',
        start_url: '.',
        scope: '.',
        background_color: '#f7f7f5',
        theme_color: '#1f3a5f',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        // Tutti i contenuti (lezioni ed esercizi) vengono salvati per l'uso offline.
        globPatterns: ['**/*.{js,css,html,svg,png,json,woff2}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        // Alla prima installazione l'app funziona offline subito, senza ricaricare.
        clientsClaim: true
      }
    })
  ],
  test: { environment: 'node', include: ['tests/**/*.test.ts'] }
} as never)
