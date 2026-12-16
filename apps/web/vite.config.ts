import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/[/\\]node_modules[/\\]framer-motion[/\\]/.test(id)) {
            return 'framer-motion';
          }
          if (/[/\\]node_modules[/\\]dexie(-react-hooks)?[/\\]/.test(id)) {
            return 'dexie';
          }
          if (/[/\\]node_modules[/\\]lucide-react[/\\]/.test(id)) {
            return 'lucide-react';
          }
        },
      },
    },
  },
});
