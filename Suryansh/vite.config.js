
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  appType: 'spa',

  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './tests/setupTests.js',
    include: ['tests/**/*.{test,spec}.{js,jsx}'],
  },
})
