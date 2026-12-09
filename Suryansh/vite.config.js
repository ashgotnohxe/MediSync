import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // SPA mode ensures dev and preview servers fall back to index.html on deep-link refreshes
  appType: 'spa',
})
