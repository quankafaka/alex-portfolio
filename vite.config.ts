import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      // Pages: the portfolio (/), the slot machine write-up (/slot/) and bonus valuation (/bonus/)
      input: {
        main: resolve(__dirname, 'index.html'),
        slot: resolve(__dirname, 'slot/index.html'),
        bonus: resolve(__dirname, 'bonus/index.html'),
      },
    },
  },
})
