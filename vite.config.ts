import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function localApiPlugin(): Plugin {
  return {
    name: 'dyo-local-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        if (!request.url?.startsWith('/api/')) {
          next()
          return
        }

        // Reload through the SSR module graph on each request so edits to API
        // routes or handlers take effect without restarting the dev server.
        void server.ssrLoadModule('/api/index.ts')
          .then((loadedModule) => {
            const api = (loadedModule as { default?: Connect.NextHandleFunction }).default
            if (typeof api !== 'function') {
              throw new Error('The local API entry point could not be loaded.')
            }
            api(request, response, next)
          })
          .catch(next)
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const serverEnvironment = loadEnv(mode, process.cwd(), '')
  Object.assign(process.env, serverEnvironment)

  return {
    plugins: [localApiPlugin(), react(), tailwindcss()],
    server: {
      port: 4173,
      watch: {
        ignored: [
          '**/.codex-temp/**',
          '**/artifacts/**',
          '**/output/**',
          '**/tmp/**',
          '**/test-results/**',
          '**/playwright-report/**',
        ],
      },
    },
    preview: {
      port: 4173,
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            'vendor-react': ['react', 'react-dom', 'react-router-dom'],
            'vendor-data': ['@supabase/supabase-js', '@tanstack/react-query', 'axios'],
            'vendor-form': ['zod', 'react-hook-form', '@hookform/resolvers'],
            'vendor-ui': [
              'lucide-react',
              '@radix-ui/react-avatar',
              '@radix-ui/react-dropdown-menu',
              '@radix-ui/react-progress',
              '@radix-ui/react-select',
              '@radix-ui/react-separator',
              '@radix-ui/react-tabs',
              '@radix-ui/react-tooltip',
            ],
          },
        },
      },
    },
  }
})
