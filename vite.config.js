import { defineConfig, configDefaults } from 'vitest/config'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/setupTests.js',
    // Loại e2e/ để Vitest không chạy nhầm test Playwright
    exclude: [...configDefaults.exclude, 'e2e/**'],
  },
})
