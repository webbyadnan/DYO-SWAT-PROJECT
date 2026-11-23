import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function localApiMiddleware(api: Connect.NextHandleFunction): Connect.NextHandleFunction {
  return (request, response, next) => {
    if (!request.url?.startsWith('/api/')) {
      next()
      return
    }

    api(request, response, next)
  }
}

function localApiPlugin(): Plugin {
  return {
    name: 'dyo-local-api',
    apply: 'serve',
    async configureServer(server) {
      const loadedModule = await server.ssrLoadModule('/api/index.ts') as {
        default?: Connect.NextHandleFunction
      }
      if (typeof loadedModule.default !== 'function') {
        throw new Error('The local API entry point could not be loaded.')
      }
      server.middlewares.use(localApiMiddleware(loadedModule.default))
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
    },
    preview: {
      port: 4173,
    },
  }
})
