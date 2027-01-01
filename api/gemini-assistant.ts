import { parseAndValidateRequest, runGeminiRepairGuidance } from '../server/geminiCore.ts'

interface NodeApiRequest {
  method?: string
  body?: unknown
}

interface NodeApiResponse {
  status(code: number): NodeApiResponse
  setHeader(name: string, value: string): void
  json(payload: unknown): void
}

export default async function handler(req: NodeApiRequest, res: NodeApiResponse) {
  res.setHeader('Cache-Control', 'no-store')

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed. Use POST.' })
    return
  }

  let body: unknown = req.body
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body)
    } catch {
      res.status(400).json({ error: 'Invalid JSON payload.' })
      return
    }
  }

  const validated = parseAndValidateRequest(body)
  if (!validated.ok) {
    res.status(validated.status).json({ error: validated.error })
    return
  }

  const apiKey = process.env.GEMINI_API_KEY || ''
  const result = await runGeminiRepairGuidance(validated.payload, apiKey)
  if (!result.ok) {
    res.status(result.status).json({ error: result.error })
    return
  }

  res.status(200).json(result.data)
}
