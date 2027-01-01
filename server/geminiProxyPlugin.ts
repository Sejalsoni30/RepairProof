import type { IncomingMessage, ServerResponse } from 'node:http'
import { loadEnv, type Connect, type Plugin } from 'vite'
import { parseAndValidateRequest, runGeminiRepairGuidance } from './geminiCore.ts'

const MAX_BODY_BYTES = 32 * 1024

function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let totalBytes = 0

    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length
      if (totalBytes > MAX_BODY_BYTES) {
        reject(new Error('BODY_TOO_LARGE'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8')
        resolve(raw ? JSON.parse(raw) : {})
      } catch {
        reject(new Error('INVALID_JSON'))
      }
    })
    req.on('error', (err) => reject(err))
  })
}

function sendJson(res: ServerResponse, statusCode: number, body: unknown) {
  res.statusCode = statusCode
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(body))
}

function createMiddleware(getApiKey: () => string): Connect.NextHandleFunction {
  return async (req, res, next) => {
    const reqUrl = req.url?.split('?')[0]
    if (reqUrl !== '/api/gemini-assistant') {
      next()
      return
    }

    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'Method Not Allowed. Use POST.' })
      return
    }

    let rawBody: unknown
    try {
      rawBody = await readJsonBody(req)
    } catch (err) {
      const msg = err instanceof Error ? err.message : ''
      if (msg === 'BODY_TOO_LARGE') {
        sendJson(res, 413, { error: 'Request payload exceeds size limit.' })
        return
      }
      sendJson(res, 400, { error: 'Invalid JSON payload.' })
      return
    }

    const validated = parseAndValidateRequest(rawBody)
    if (!validated.ok) {
      sendJson(res, validated.status, { error: validated.error })
      return
    }

    const result = await runGeminiRepairGuidance(validated.payload, getApiKey())
    if (!result.ok) {
      sendJson(res, result.status, { error: result.error })
      return
    }

    sendJson(res, 200, result.data)
  }
}

export function geminiProxyPlugin(mode: string): Plugin {
  const resolveKey = () => {
    const env = loadEnv(mode, process.cwd(), '')
    return process.env.GEMINI_API_KEY || env.GEMINI_API_KEY || ''
  }

  return {
    name: 'repairproof-gemini-proxy',
    configureServer(server) {
      server.middlewares.use(createMiddleware(resolveKey))
    },
    configurePreviewServer(server) {
      server.middlewares.use(createMiddleware(resolveKey))
    },
  }
}
