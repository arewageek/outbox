import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  build: {
    // The Go host embeds this folder.
    outDir: '../host/internal/webui/dist',
    emptyOutDir: true,
  },
})
