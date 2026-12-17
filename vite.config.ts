import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwind(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'XAX Electronics Lab',
        short_name: 'XAX Lab',
        lang: 'vi',
        theme_color: '#0c0f14',
        background_color: '#0c0f14',
        display: 'standalone',
        start_url: './',
        icons: [
          { src: 'xax.svg', sizes: 'any', type: 'image/svg+xml' },
          ...[192, 512].map((size) => ({
            src: 'xax-' + size + '.png',
            sizes: size + 'x' + size,
            type: 'image/png',
          })),
        ],
      },
      workbox: { globPatterns: ['**/*.{html,js,css,woff2,png,svg,webmanifest}'] },
    }),
  ],
})
