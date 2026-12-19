import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { handleCharacters } from './server/handleCharacters.js'

/** /api/characters on the dev and preview servers (on Vercel, api/characters.js does this). */
function localApi(env) {
  const mount = (server) => {
    server.middlewares.use('/api', (req, res) => {
      // the '/api' prefix is already cut off req.url here
      if (req.url.split('?')[0] === '/characters') return handleCharacters(req, res, { env })
      res.statusCode = 404
      res.end('Not found')
    })
  }
  return { name: 'local-api', configureServer: mount, configurePreviewServer: mount }
}

export default defineConfig(({ mode }) => ({
  // '' loads every variable, not only VITE_*: these stay on the server side
  plugins: [vue(), localApi(loadEnv(mode, process.cwd(), ''))],
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.js'],
    restoreMocks: true,
  },
}))
