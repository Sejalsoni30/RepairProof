import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Lock,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useState } from 'react'
import { useLanguage } from '../../i18n/LanguageContext'
import { cn } from '../../lib/cn'
import {
  requestAiRepairGuidance,
  type AiAssistantMode,
  type AiRepairGuidanceResult,
} from '../../lib/geminiService'
import type { RepairRecord } from '../../types/repair'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'

interface AiRepairAssistantProps {
  record: RepairRecord
  defaultMode?: AiAssistantMode
}

export function AiRepairAssistant({
  record,
  defaultMode = 'repair_brief',
}: AiRepairAssistantProps) {
  const { lang } = useLanguage()
  const hasAfter = Object.values(record.afterHardware).some((e) => e.status !== null)
  const hasEstimate =
    Boolean(record.repair.estimatedCost) || (record.repair.estimateItems?.length ?? 0) > 0

  const [mode, setMode] = useState<AiAssistantMode>(defaultMode)
  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<AiRepairGuidanceResult | null>(null)

  const modeOptions: Array<{ id: AiAssistantMode; label: string; enabled: boolean }> = [
    {
      id: 'repair_brief',
      label: lang === 'hi' ? 'रिपेयर-पूर्व जांच सारांश' : 'Pre-Repair Check Focus',
      enabled: true,
    },
    {
      id: 'estimate_review',
      label: lang === 'hi' ? 'अनुमान व पार्ट स्पष्टता' : 'Estimate & Parts Clarity',
      enabled: hasEstimate || Boolean(record.repair.proposedRepair),
    },
    {
      id: 'after_comparison',
      label: lang === 'hi' ? 'रिपेयर-बाद तुलना सारांश' : 'After-Repair Comparison',
      enabled: hasAfter,
    },
  ]

  const runAnalysis = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const data = await requestAiRepairGuidance({
        record,
        mode,
        lang,
        customQuestion: question.trim() || undefined,
      })
      setResult(data)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === 'hi'
            ? 'AI सहायक अभी उपलब्ध नहीं है।'
            : 'Unable to reach Gemini AI assistant right now.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="no-print space-y-4 border-(--primary-soft-border)">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-(--border) pb-3">
        <div className="flex items-start gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-(--primary-soft) text-(--primary-ink)">
            <Sparkles className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-(--text-primary)">
                {lang === 'hi'
                  ? 'Gemini AI रिपेयर सहायक (निष्पक्ष मार्गदर्शन)'
                  : 'Gemini AI Repair Assistant (Neutral Guidance)'}
              </h2>
              <Badge tone="emerald">
                <Lock className="h-3 w-3" />
                {lang === 'hi' ? 'सुरक्षित सर्वर प्रॉक्सी' : 'Server-Side Key'}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-(--text-secondary)">
              {lang === 'hi'
                ? 'डिवाइस मॉडल, लक्षण और क्षति नोट्स के आधार पर निष्पक्ष जांच बिंदु। नाम, IMEI, फ़ोन नंबर और हस्ताक्षर नहीं भेजे जाते।'
                : 'Anonymized repair summary & clarity checklist. Owner name, IMEI, phone, email, and signatures are never sent.'}
            </p>
          </div>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap gap-2">
        {modeOptions
          .filter((opt) => opt.enabled)
          .map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setMode(opt.id)}
              className={cn(
                'cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold transition',
                mode === opt.id
                  ? 'border-(--primary) bg-(--primary) text-white'
                  : 'border-(--border) bg-(--surface-secondary) text-(--text-secondary) hover:border-(--border-hover) hover:text-(--text-primary)',
              )}
            >
              {opt.label}
            </button>
          ))}
      </div>

      <form onSubmit={(e) => void runAnalysis(e)} className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          maxLength={300}
          placeholder={
            lang === 'hi'
              ? 'वैकल्पिक सवाल लिखें (जैसे: स्क्रीन बदलने पर किन बातों की पुष्टि करें?)'
              : 'Optional question (e.g. What warranty/seal points should both sides confirm?)'
          }
          className="min-h-10 flex-1 rounded-xl border border-(--border-strong) bg-(--surface-input) px-3.5 text-xs text-(--text-primary) placeholder:text-(--text-muted) focus:border-(--primary) focus:outline-none sm:text-sm"
        />
        <Button
          type="submit"
          size="md"
          variant="primary"
          loading={loading}
          icon={<Send className="h-3.5 w-3.5" />}
        >
          {loading
            ? lang === 'hi'
              ? 'विश्लेषण जारी...'
              : 'Analyzing...'
            : result
              ? lang === 'hi'
                ? 'पुनः विश्लेषण करें'
                : 'Refresh AI Brief'
              : lang === 'hi'
                ? 'AI सहायता लें'
                : 'Analyze with Gemini AI'}
        </Button>
      </form>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-(--warning-border) bg-(--warning-bg) px-3.5 py-2.5 text-xs text-(--warning)">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result && (
        <div className="space-y-4 rounded-2xl border border-(--border) bg-(--surface-secondary) p-4">
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold tracking-wider text-(--primary-ink) uppercase">
                {lang === 'hi' ? 'सारांश' : 'Neutral Summary'}
              </span>
              <span className="font-mono text-[10px] text-(--text-muted)">
                {result.model}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-(--text-primary) sm:text-sm">
              {result.summary}
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {result.checksToVerify.length > 0 && (
              <div className="rounded-xl border border-(--border) bg-(--surface) p-3">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-(--text-primary)">
                  <CheckCircle2 className="h-3.5 w-3.5 text-(--primary-ink)" />
                  {lang === 'hi' ? 'जांच के मुख्य बिंदु' : 'Checks to Verify'}
                </p>
                <ul className="space-y-1.5 text-xs leading-relaxed text-(--text-secondary)">
                  {result.checksToVerify.map((item, idx) => (
                    <li key={idx}>• {item}</li>
                  ))}
                </ul>
              </div>
            )}

            {result.questionsForShop.length > 0 && (
              <div className="rounded-xl border border-(--border) bg-(--surface) p-3">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-(--text-primary)">
                  <HelpCircle className="h-3.5 w-3.5 text-(--primary-ink)" />
                  {lang === 'hi' ? 'स्पष्ट करने योग्य प्रश्न' : 'Questions to Clarify'}
                </p>
                <ul className="space-y-1.5 text-xs leading-relaxed text-(--text-secondary)">
                  {result.questionsForShop.map((item, idx) => (
                    <li key={idx}>• {item}</li>
                  ))}
                </ul>
              </div>
            )}

            {result.neutralCautions.length > 0 && (
              <div className="rounded-xl border border-(--border) bg-(--surface) p-3">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-(--text-primary)">
                  <AlertTriangle className="h-3.5 w-3.5 text-(--warning)" />
                  {lang === 'hi' ? 'सामान्य सावधानियाँ' : 'Practical Reminders'}
                </p>
                <ul className="space-y-1.5 text-xs leading-relaxed text-(--text-secondary)">
                  {result.neutralCautions.map((item, idx) => (
                    <li key={idx}>• {item}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-(--text-muted)">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-(--primary-ink)" />
            <span>{result.disclaimer}</span>
          </p>
        </div>
      )}
    </Card>
  )
}
