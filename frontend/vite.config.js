// Vite development server configuration for the React frontend.
// Forward API calls to Django's API Gateway when the frontend is opened
// directly on port 5173 instead of through the Traefik reverse proxy.
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    // Consul performs its health check using http://frontend:5173/.
    // Vite must allow this Docker service hostname or it returns HTTP 403,
    // causing Consul to mark the frontend critical and Traefik to omit its router.
    allowedHosts: ['frontend', 'localhost', '127.0.0.1'],
    proxy: {
      '/api': {
        target: process.env.VITE_PROXY_TARGET || 'http://api-gateway:8000',
        changeOrigin: true,
      },
      '/media-files': {
        target: process.env.VITE_PROXY_TARGET || 'http://api-gateway:8000',
        changeOrigin: true,
      },
      '/health': {
        target: process.env.VITE_PROXY_TARGET || 'http://api-gateway:8000',
        changeOrigin: true,
      },
    },
  },
})
