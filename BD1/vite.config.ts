import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

// https://vitejs.dev/config/
const r = (p: string) => new URL(p, import.meta.url).pathname

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@/components': r('./src/components'),
      '@/chapters': r('./src/chapters'),
      '@/utils': r('./src/utils'),
      '@/store': r('./src/store'),
      '@/assets': r('./src/assets')
    }
  }
})
