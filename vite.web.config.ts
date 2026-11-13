import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Browser preview: serves only the UI (no Electron). Used by `npm run dev:web`.
 * The UI then runs on demo data, see docs/ARCHITECTURE.md ("Browser preview mode").
 */
export default defineConfig({
  root: resolve(__dirname, 'src/renderer'),
  resolve: {
    alias: {
      '@shared': resolve(__dirname, 'src/shared'),
      '@renderer': resolve(__dirname, 'src/renderer')
    }
  },
  plugins: [react()],
  server: { port: 5199, strictPort: true }
})
