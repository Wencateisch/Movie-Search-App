import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The app is deployed both as a website and inside a Capacitor WebView.
// `base: './'` keeps asset URLs relative so the same build works when the
// bundle is served from a file:// style origin or a sub-path (GitHub Pages).
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
  },
  build: {
    target: 'es2020',
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    cssCodeSplit: true,
  },
});
