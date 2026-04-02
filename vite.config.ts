import { request as httpRequest } from 'node:http'
import { request as httpsRequest } from 'node:https'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { loadEnv, type Plugin } from 'vite'

function createGigaChatProxyPlugin(mode: string): Plugin {
  const env = loadEnv(mode, process.cwd(), '')
  const apiUrl = env.VITE_GIGACHAT_API_URL || 'https://gigachat.devices.sberbank.ru/api/v1/chat/completions'
  const accessToken = env.VITE_GIGACHAT_ACCESS_TOKEN
  const useMockApi = env.VITE_USE_MOCK_API === 'true'

  const registerMiddleware = (
    registerUse: (handler: (req: NodeJS.ReadableStream & { method?: string; url?: string }, res: NodeJS.WritableStream & { statusCode?: number; setHeader: (name: string, value: string) => void; end: (chunk?: string | Buffer) => void; writeHead: (statusCode: number, headers?: Record<string, string>) => void }) => void) => void,
  ) => {
    registerUse(async (req, res) => {
      if (req.url !== '/api/gigachat' || req.method !== 'POST') {
        return
      }

      if (useMockApi) {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' })
        res.end(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: 'Mock-режим активен. Установите VITE_USE_MOCK_API=false и укажите реальный токен GigaChat.',
                },
              },
            ],
          }),
        )
        return
      }

      if (!accessToken) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
        res.end('Не задан VITE_GIGACHAT_ACCESS_TOKEN в .env')
        return
      }

      try {
        const chunks: Buffer[] = []
        for await (const chunk of req) {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
        }

        const targetUrl = new URL(apiUrl)
        const client = targetUrl.protocol === 'https:' ? httpsRequest : httpRequest
        const body = Buffer.concat(chunks)

        await new Promise<void>((resolve, reject) => {
          const upstream = client(
            {
              protocol: targetUrl.protocol,
              hostname: targetUrl.hostname,
              port: targetUrl.port,
              path: `${targetUrl.pathname}${targetUrl.search}`,
              method: 'POST',
              rejectUnauthorized: false,
              headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
                Accept: 'text/event-stream, application/json',
                'Content-Length': String(body.length),
              },
            },
            (upstreamResponse) => {
              const headers: Record<string, string> = {
                'Content-Type': upstreamResponse.headers['content-type'] ?? 'application/json; charset=utf-8',
              }

              res.writeHead(upstreamResponse.statusCode ?? 502, headers)
              upstreamResponse.on('error', reject)
              upstreamResponse.on('end', resolve)
              upstreamResponse.pipe(res as NodeJS.WritableStream)
            },
          )

          upstream.on('error', reject)
          upstream.write(body)
          upstream.end()
        })
      } catch (error) {
        res.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' })
        res.end(error instanceof Error ? error.message : 'Ошибка прокси GigaChat')
      }
    })
  }

  return {
    name: 'gigachat-proxy',
    configureServer(server) {
      registerMiddleware((handler) => server.middlewares.use(handler))
    },
    configurePreviewServer(server) {
      registerMiddleware((handler) => server.middlewares.use(handler))
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), createGigaChatProxyPlugin(mode)],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    globals: true,
    css: true,
  },
}))
