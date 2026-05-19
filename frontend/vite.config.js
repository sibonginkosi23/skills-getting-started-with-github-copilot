import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/auth': 'http://localhost:8000',
      '/jobs': 'http://localhost:8000',
      '/applications': 'http://localhost:8000',
      '/files': 'http://localhost:8000',
      '/profiles': 'http://localhost:8000',
      '/admin': 'http://localhost:8000',
    },
  },
})
