import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    // In development, forward API calls to a running host.
    proxy: {
      '/join': 'http://localhost:4321',
      '/api': 'http://localhost:4321',
    },
  },
  build: {
    // The Go host embeds this folder. Go needs it to exist before the first web
    // build, so dist/.gitkeep is committed. emptyOutDir deletes that file, and
    // the copy in public/ puts it back.
    outDir: '../host/internal/webui/dist',
    emptyOutDir: true,
  },
})
