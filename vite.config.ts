import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'

export default defineConfig(({ mode }) => {
  // Dev only: staging/production builds call /api same-origin through Caddy.
  const env = loadEnv(mode, process.cwd(), '')
  return {
    base: '/guru/',
    plugins: [react(), tailwindcss()],
    server: { proxy: { '/api': env.API_PROXY_TARGET || 'http://localhost:3000' } },
    test: { environment: 'jsdom', setupFiles: ['src/test/setup.ts'] },
  }
})
