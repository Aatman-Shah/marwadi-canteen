import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import imageHandler from './api/image.js'
import ownerLoginHandler from './api/owner-login.js'
import ownerDataHandler from './api/owner-data.js'
import customerDataHandler from './api/customer-data.js'
import receiptDownloadHandler from './api/receipt-download.js'

/** Run the Vercel API handlers inside `vite dev` for local review. */
function localApi() {
  const handlers = {
    '/api/image': imageHandler,
    '/api/owner-login': ownerLoginHandler,
    '/api/owner-data': ownerDataHandler,
    '/api/customer-data': customerDataHandler,
    '/api/receipt-download': receiptDownloadHandler,
  }

  return {
    name: 'marwadi-local-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url || '/', 'http://localhost')
        const handler = handlers[url.pathname]
        if (!handler) return next()

        req.query = Object.fromEntries(url.searchParams.entries())
        if (req.method === 'POST') {
          let raw = ''
          for await (const chunk of req) raw += chunk.toString()
          try { req.body = raw ? JSON.parse(raw) : {} } catch { req.body = {} }
        }

        const localRes = {
          statusCode: 200,
          headers: {},
          setHeader(key, value) { this.headers[key] = value },
          status(code) { this.statusCode = code; return this },
          json(payload) {
            this.setHeader('Content-Type', 'application/json')
            for (const [key, value] of Object.entries(this.headers)) res.setHeader(key, value)
            res.statusCode = this.statusCode
            res.end(JSON.stringify(payload))
          },
          send(body) {
            for (const [key, value] of Object.entries(this.headers)) res.setHeader(key, value)
            res.statusCode = this.statusCode
            res.end(body)
          },
        }

        try {
          await handler(req, localRes)
        } catch (error) {
          if (!res.headersSent) {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ error: error.message || 'Local API error.' }))
          }
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  Object.assign(process.env, env)

  return {
    plugins: [react(), localApi()],
    build: { outDir: 'dist' },
  }
})
