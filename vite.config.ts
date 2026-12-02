import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      // Two pages: the portfolio (/) and the slot machine write-up (/slot/)
      input: {
        main: resolve(__dirname, 'index.html'),
        slot: resolve(__dirname, 'slot/index.html'),
      },
    },
  },
})
