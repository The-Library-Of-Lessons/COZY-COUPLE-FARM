import fs from 'node:fs'
import { defineConfig, mergeConfig } from 'vite'
import { defineConfig as vitestDefineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const dataUriLoader = {
  name: 'dataUri-loader',
  transform(_: string, id: string) {
    const [filePath, query] = id.split('?')
    if (query !== 'dataUri') return null

    const data = fs.readFileSync(filePath)
    const base64Image = Buffer.from(data).toString('base64')
    const ext = filePath.split('.').pop() || 'png'
    return `export default 'data:image/${ext};base64,${base64Image}';`
  },
}

const viteConfig = defineConfig({
  legacy: {
    inconsistentCjsInterop: true,
  },
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/') || id.includes('node_modules/scheduler/')) {
            return 'react-vendor'
          }
          if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) {
            return 'firebase-vendor'
          }
          return undefined
        },
      },
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      devOptions: { enabled: false },
      injectRegister: 'auto',
      filename: 'service-worker.js',
      manifest: {
        name: 'Cozy Couple Farm',
        short_name: 'Cozy Farm',
        description: 'A cozy 2-player co-op farming game built on Farmhand.',
        theme_color: '#5f8d4e',
        background_color: '#f7efe1',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        icons: [
          {
            src: '/assets/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
    dataUriLoader,
  ],
  define: {
    global: 'globalThis',
  },
})

const vitestConfig = vitestDefineConfig({
  test: {
    watch: false,
    globals: true,
    environment: 'node',
    setupFiles: './src/testSetup.ts',
    restoreMocks: true,
    include: [
      'tests/**/*.test.ts',
      'src/farmhand/game-logic/reducers/**/*.test.ts',
      'src/farmhand/services/**/*.test.ts',
      'src/farmhand/data/**/*.test.ts',
      'src/farmhand/utils/**/*.test.ts',
    ],
    server: {
      deps: {
        inline: ['@jeremyckahn/farmhand-shuffle'],
      },
    },
  },
})

export default mergeConfig(viteConfig, vitestConfig)
