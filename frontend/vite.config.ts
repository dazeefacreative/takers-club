import { defineConfig } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

function figmaAssetResolver() {
  return {
    name: 'figma-asset-resolver',
    resolveId(id) {
      if (id.startsWith('figma:asset/')) {
        const filename = id.replace('figma:asset/', '')
        return path.resolve(__dirname, 'src/assets', filename)
      }
    },
  }
}

// Proxy through Vite so local browser requests avoid the live API's CORS
// restrictions. The API rejects the local Origin header, so strip it on the
// server-side proxy request. Override with API_PROXY_TARGET for local backend.
const apiTarget = process.env.API_PROXY_TARGET || 'https://api.takersclub.store'

function removeOriginHeader(proxy) {
  proxy.on('proxyReq', (proxyReq) => {
    proxyReq.removeHeader('origin')
  })
}

export default defineConfig({
  plugins: [
    figmaAssetResolver(),
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  assetsInclude: ['**/*.svg', '**/*.csv'],

  // ─── Dev proxy — forwards backend asset and API calls to Node backend ─────
  server: {
    // Fixed port so Paystack's local callback (APP_URL in backend/.env) always
    // lands on this project rather than whichever app grabbed 5173 first.
    port: 5180,
    strictPort: true,
    proxy: {
      '/api': {
        target: apiTarget,
        changeOrigin: true,
        configure: removeOriginHeader,
      },
      '/uploads': {
        target: apiTarget,
        changeOrigin: true,
        configure: removeOriginHeader,
      },
    },
  },
})
