import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Web deployment is mounted beneath /convoy-assets; Capacitor packages dist as root.
  base: process.env.CAPACITOR_BUILD === 'true' ? '/' : '/convoy-assets/',
  server: {
    port: 5174,
  },
});
