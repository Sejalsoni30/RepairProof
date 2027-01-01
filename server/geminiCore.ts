export type AiAssistantMode = 'repair_brief' | 'estimate_review' | 'after_comparison'

export interface AiRepairContextPayload {
  mode: AiAssistantMode
  lang: 'en' | 'hi'
  customQuestion?: string
  device: {
    brand: string
    model: string
    osVersion: string
  }
  reportedIssue: string
  proposedRepair: string
  estimatedCost: string
  damageSummary: string[]
  hardwareIssues: string[]
  estimateBreakdown?: string[]
  partsBreakdown?: string[]
  comparisonSummary?: {
    noChange: number
    issueResolved: number
    newIssueDetected: number
    unableToTest: number
    changedItems: string[]
  }
}

export interface AiRepairGuidanceResult {
  summary: string
  checksToVerify: string[]
  questionsForShop: string[]
  neutralCautions: string[]
  disclaimer: string
  model: string
}

const GEMINI_MODEL_CANDIDATES = ['gemini-3.5-flash-lite', 'gemini-flash-latest'] as const

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return ''
  return val
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[redacted-email]')
    .replace(/\b\d{10,16}\b/g, '[redacted-id]')
    .trim()
    .slice(0, maxLen)
}

function sanitizeArray(arr: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(arr)) return []
  return arr
    .slice(0, maxItems)
    .map((item) => sanitizeText(item, maxLen))
    .filter(Boolean)
}

export function parseAndValidateRequest(rawBody: unknown): {
  ok: true
  payload: AiRepairContextPayload
} | {
  ok: false
  status: number
  error: string
} {
  if (!rawBody || typeof rawBody !== 'object') {
    return { ok: false, status: 400, error: 'Invalid JSON request body.' }
  }
  const body = rawBody as Record<string, unknown>
  const mode = body.mode
  if (mode !== 'repair_brief' && mode !== 'estimate_review' && mode !== 'after_comparison') {
    return { ok: false, status: 400, error: 'Unsupported assistant mode.' }
  }

  const lang = body.lang === 'hi' ? 'hi' : 'en'
  const dev = (body.device && typeof body.device === 'object' ? body.device : {}) as Record<
    string,
    unknown
  >
  const compRaw =
    body.comparisonSummary && typeof body.comparisonSummary === 'object'
      ? (body.comparisonSummary as Record<string, unknown>)
      : undefined

  return {
    ok: true,
    payload: {
      mode,
      lang,
      customQuestion: sanitizeText(body.customQuestion, 300) || undefined,
      device: {
        brand: sanitizeText(dev.brand, 80) || 'Smartphone',
        model: sanitizeText(dev.model, 100) || 'Unknown Model',
        osVersion: sanitizeText(dev.osVersion, 60) || 'Not specified',
      },
      reportedIssue: sanitizeText(body.reportedIssue, 400),
      proposedRepair: sanitizeText(body.proposedRepair, 400),
      estimatedCost: sanitizeText(body.estimatedCost, 60),
      damageSummary: sanitizeArray(body.damageSummary, 16, 180),
      hardwareIssues: sanitizeArray(body.hardwareIssues, 16, 180),
      estimateBreakdown: sanitizeArray(body.estimateBreakdown, 15, 160),
      partsBreakdown: sanitizeArray(body.partsBreakdown, 15, 160),
      comparisonSummary: compRaw
        ? {
            noChange: Number(compRaw.noChange) || 0,
            issueResolved: Number(compRaw.issueResolved) || 0,
            newIssueDetected: Number(compRaw.newIssueDetected) || 0,
            unableToTest: Number(compRaw.unableToTest) || 0,
            changedItems: sanitizeArray(compRaw.changedItems, 16, 180),
          }
        : undefined,
    },
  }
}

export async function runGeminiRepairGuidance(
  payload: AiRepairContextPayload,
  apiKey: string,
): Promise<{ ok: true; data: AiRepairGuidanceResult } | { ok: false; status: number; error: string }> {
  const trimmedKey = apiKey.trim()
  if (!trimmedKey) {
    return {
      ok: false,
      status: 503,
      error: 'Gemini server key (GEMINI_API_KEY) is not configured on the backend.',
    }
  }

  const languageName =
    payload.lang === 'hi'
      ? 'Simple everyday Hindi (Devanagari script, easy consumer phrasing)'
      : 'Clear, concise English'

  const systemInstruction = [
    'You are RepairProof AI Helper, a neutral smartphone repair documentation assistant for customers and independent repair shops in India.',
    'STRICT SAFETY & NEUTRALITY RULES:',
    '1. Remain strictly neutral and fair to both the phone owner and the repair shop. NEVER accuse anyone of wrongdoing, fraud, overcharging, or intentional damage.',
    '2. Never claim that a web browser can inspect restricted Android system settings, hidden OS diagnostics, or hardware sensors directly — always frame checks as user/shop physical verification.',
    '3. Keep advice practical, concise, and focused on clarity, backup safety, realistic expectations, and transparent repair documentation.',
    `4. Respond entirely in ${languageName}.`,
  ].join('\n')

  const taskPrompt = JSON.stringify(
    {
      task: payload.mode,
      device: payload.device,
      reportedIssue: payload.reportedIssue || 'Not specified',
      proposedRepair: payload.proposedRepair || 'Not specified',
      estimatedCostINR: payload.estimatedCost || 'Not specified',
      damageSummary: payload.damageSummary,
      hardwareChecksFlagged: payload.hardwareIssues,
      estimateBreakdown: payload.estimateBreakdown,
      replacementParts: payload.partsBreakdown,
      afterRepairComparison: payload.comparisonSummary,
      userQuestion: payload.customQuestion || null,
    },
    null,
    2,
  )

  try {
    let usedModel: string = GEMINI_MODEL_CANDIDATES[0]
    let response: Response | null = null

    for (const candidateModel of GEMINI_MODEL_CANDIDATES) {
      usedModel = candidateModel
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${candidateModel}:generateContent`
      const attempt = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': trimmedKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemInstruction }],
          },
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `Analyze this anonymized RepairProof record snapshot and return structured neutral guidance:\n\n${taskPrompt}`,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.35,
            maxOutputTokens: 900,
            responseMimeType: 'application/json',
            responseSchema: {
              type: 'OBJECT',
              properties: {
                summary: {
                  type: 'STRING',
                  description: '2-3 sentence neutral overview helpful to both customer and technician.',
                },
                checksToVerify: {
                  type: 'ARRAY',
                  items: { type: 'STRING' },
                  description: '3 to 4 practical physical hardware/functional checks to verify together.',
                },
                questionsForShop: {
                  type: 'ARRAY',
                  items: { type: 'STRING' },
                  description: '2 to 4 polite, constructive clarity questions before proceeding.',
                },
                neutralCautions: {
                  type: 'ARRAY',
                  items: { type: 'STRING' },
                  description: '2 to 3 helpful advisories (e.g. backup reminder, waterproof seal notice, part grade clarity).',
                },
              },
              required: ['summary', 'checksToVerify', 'questionsForShop', 'neutralCautions'],
            },
          },
        }),
      })
      response = attempt
      if (attempt.status !== 404) {
        break
      }
    }

    if (!response) {
      return { ok: false, status: 502, error: 'Unable to invoke Gemini API.' }
    }

    if (!response.ok) {
      const errText = await response.text().catch(() => '')
      let safeMessage = `Gemini service returned HTTP ${response.status}.`
      if (response.status === 429) {
        safeMessage = 'Gemini rate limit reached. Please wait a moment and try again.'
      } else if (response.status === 400 || response.status === 403) {
        safeMessage = 'Gemini request was rejected by upstream API configuration or restrictions.'
      }
      if (errText && errText.includes('API_KEY_INVALID')) {
        safeMessage = 'Configured server GEMINI_API_KEY was reported invalid by Google AI.'
      }
      return { ok: false, status: response.status >= 500 ? 502 : response.status, error: safeMessage }
    }

    const resultJson = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string; thought?: boolean }> }
      }>
    }

    const parts = resultJson.candidates?.[0]?.content?.parts ?? []
    const rawText =
      parts.find((part) => !part.thought && typeof part.text === 'string')?.text ??
      parts.find((part) => typeof part.text === 'string')?.text
    if (!rawText) {
      return { ok: false, status: 502, error: 'Gemini returned an empty response.' }
    }

    const parsed = JSON.parse(rawText) as {
      summary?: string
      checksToVerify?: string[]
      questionsForShop?: string[]
      neutralCautions?: string[]
    }

    return {
      ok: true,
      data: {
        summary: String(parsed.summary || '').trim(),
        checksToVerify: sanitizeArray(parsed.checksToVerify, 5, 220),
        questionsForShop: sanitizeArray(parsed.questionsForShop, 5, 220),
        neutralCautions: sanitizeArray(parsed.neutralCautions, 5, 220),
        disclaimer:
          payload.lang === 'hi'
            ? 'यह AI सहायता केवल सामान्य मार्गदर्शन के लिए है। कृपया किसी भी तकनीकी या बिल संबंधी बिंदु की पुष्टि शॉप तकनीशियन के साथ भौतिक जांच करके ही करें।'
            : 'AI guidance is informational only. Always verify physical hardware condition, parts, and estimates together with the technician.',
        model: usedModel,
      },
    }
  } catch {
    return {
      ok: false,
      status: 502,
      error: 'Could not reach Gemini API from server proxy. Check network connectivity.',
    }
  }
}
