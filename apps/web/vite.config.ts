import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [tailwindcss(), react()],
  build: {
    // The Go host embeds this folder. Go needs it to exist before the first web
    // build, so dist/.gitkeep is committed. emptyOutDir deletes that file, and
    // the copy in public/ puts it back.
    outDir: '../host/internal/webui/dist',
    emptyOutDir: true,
  },
})
