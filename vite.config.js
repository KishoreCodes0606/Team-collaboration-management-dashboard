import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 3000,
    open: true,
    watch: {
      // Ignore the agent's own working files so their churn doesn't trigger reloads
      ignored: ['.freebuff/**', '**/*.db-wal', '**/*.db']
    }
  }
});
