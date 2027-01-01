import { HARDWARE_TESTS } from '../constants/hardwareTests'
import { buildComparisonSummary } from './comparison'
import type { RepairRecord } from '../types/repair'

export type AiAssistantMode = 'repair_brief' | 'estimate_review' | 'after_comparison'

export interface AiRepairGuidanceResult {
  summary: string
  checksToVerify: string[]
  questionsForShop: string[]
  neutralCautions: string[]
  disclaimer: string
  model: string
}

function scrubPii(text: string): string {
  return text
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[redacted]')
    .replace(/\b\d{10,16}\b/g, '[redacted]')
    .trim()
}

/**
 * Builds an anonymized, PII-free payload from a RepairRecord (excludes owner name,
 * IMEI, phone numbers, email addresses, shop contact details, and signatures)
 * and calls the server-side `/api/gemini-assistant` proxy.
 */
export async function requestAiRepairGuidance(params: {
  record: RepairRecord
  mode: AiAssistantMode
  lang: 'en' | 'hi'
  customQuestion?: string
}): Promise<AiRepairGuidanceResult> {
  const { record, mode, lang, customQuestion } = params

  const damageSummary: string[] = []
  if (record.damage.screenCracks.present) {
    damageSummary.push(`Screen cracks (${record.damage.screenCracks.severity ?? 'noted'}): ${scrubPii(record.damage.screenCracks.notes)}`)
  }
  if (record.damage.bodyScratches.present) {
    damageSummary.push(`Body scratches (${record.damage.bodyScratches.severity ?? 'noted'}): ${scrubPii(record.damage.bodyScratches.notes)}`)
  }
  if (record.damage.cameraDamage.present) {
    damageSummary.push(`Camera glass/lens (${record.damage.cameraDamage.severity ?? 'noted'}): ${scrubPii(record.damage.cameraDamage.notes)}`)
  }
  if (record.damage.backPanelDamage.present) {
    damageSummary.push(`Back panel (${record.damage.backPanelDamage.severity ?? 'noted'}): ${scrubPii(record.damage.backPanelDamage.notes)}`)
  }
  if (record.damage.otherDefects.present) {
    damageSummary.push(`Other defect: ${scrubPii(record.damage.otherDefects.notes)}`)
  }
  for (const m of record.damage.bodyMapMarkers ?? []) {
    damageSummary.push(`Body map [${m.face} ${m.zone}, ${m.severity}]: ${scrubPii(m.note)}`)
  }

  const hardwareIssues: string[] = []
  for (const t of HARDWARE_TESTS) {
    const entry = record.beforeHardware[t.id]
    if (!entry) continue
    if (entry.status === 'problem' || entry.status === 'unable') {
      hardwareIssues.push(
        `${t.en.label}: ${entry.status}${entry.notes ? ` (${scrubPii(entry.notes)})` : ''}`,
      )
    }
  }

  const estimateBreakdown = (record.repair.estimateItems ?? []).map(
    (item) => `${scrubPii(item.description)} [${item.category}] x${item.qty} @ INR ${item.unitCost}`,
  )

  const partsBreakdown = (record.replacementParts ?? []).map(
    (p) => `${scrubPii(p.partName)} (${p.origin}, warranty ${p.warrantyMonths}m)`,
  )

  const hasAfter = Object.values(record.afterHardware).some((e) => e.status !== null)
  const comparisonSummary = hasAfter
    ? (() => {
        const comp = buildComparisonSummary(record.beforeHardware, record.afterHardware)
        const changedItems = comp.rows
          .filter((r) => r.result !== 'no_change')
          .map((r) => {
            const label = HARDWARE_TESTS.find((t) => t.id === r.testId)?.en.label ?? r.testId
            return `${label}: before=${r.before.status ?? 'unset'} -> after=${r.after.status ?? 'unset'} (${r.result})`
          })
        return {
          noChange: comp.noChange,
          issueResolved: comp.issueResolved,
          newIssueDetected: comp.newIssueDetected,
          unableToTest: comp.unableToTest,
          changedItems,
        }
      })()
    : undefined

  const response = await fetch('/api/gemini-assistant', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mode,
      lang,
      customQuestion: customQuestion ? scrubPii(customQuestion) : undefined,
      device: {
        brand: scrubPii(record.device.brand || 'Smartphone'),
        model: scrubPii(record.device.model || 'Unknown Model'),
        osVersion: scrubPii(record.device.androidVersion || 'Not specified'),
      },
      reportedIssue: scrubPii(record.repair.reportedIssue || ''),
      proposedRepair: scrubPii(record.repair.proposedRepair || ''),
      estimatedCost: scrubPii(record.repair.estimatedCost || ''),
      damageSummary,
      hardwareIssues,
      estimateBreakdown,
      partsBreakdown,
      comparisonSummary,
    }),
  })

  const json = (await response.json().catch(() => ({}))) as Partial<AiRepairGuidanceResult> & {
    error?: string
  }

  if (!response.ok) {
    throw new Error(json.error || `AI assistant error (HTTP ${response.status})`)
  }

  return json as AiRepairGuidanceResult
}
