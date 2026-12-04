import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Forward /api/... to the Express API during `npm run dev` / `npm run preview`
// (Docker uses nginx.conf for the same thing).
const apiProxy = {
  '/api': {
    target: 'http://localhost:5000',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api/, ''),
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { proxy: apiProxy },
  preview: { proxy: apiProxy },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/setupTests.js',
    include: ['src/**/*.test.{js,jsx}'],
  },
})
