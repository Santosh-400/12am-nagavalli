import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    allowedHosts: true,
    watch: {
      ignored: ['**/src-tauri/**'],
    },
  },
  preview: {
    allowedHosts: true,
  },
});
