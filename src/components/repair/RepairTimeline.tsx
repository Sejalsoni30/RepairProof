import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FilePlus2,
  PackageCheck,
  Send,
  ShieldCheck,
  Store,
  Wrench,
} from 'lucide-react'
import { useState } from 'react'
import { useLanguage } from '../../i18n/LanguageContext'
import { cn } from '../../lib/cn'
import { formatDateTime } from '../../lib/format'
import { getStageIndex, LIFECYCLE_STAGES } from '../../lib/lifecycle'
import type { ActorRole, LifecycleStage, StatusHistoryEntry } from '../../types/repair'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'

const STAGE_META: Record<
  LifecycleStage,
  { en: string; hi: string; icon: typeof FilePlus2 }
> = {
  repair_created: { en: 'Repair created', hi: 'रिपेयर रिकॉर्ड बना', icon: FilePlus2 },
  before_completed: { en: 'Before inspection completed', hi: 'पहले की जांच पूर्ण', icon: ClipboardCheck },
  shop_confirmed: { en: 'Shop confirmed', hi: 'शॉप ने पुष्टि की', icon: Store },
  in_progress: { en: 'Repair in progress', hi: 'रिपेयर चल रही है', icon: Wrench },
  ready_for_pickup: { en: 'Ready for pickup', hi: 'लेने के लिए तैयार', icon: PackageCheck },
  after_completed: { en: 'After inspection completed', hi: 'बाद की जांच पूर्ण', icon: ShieldCheck },
  closed: { en: 'Repair closed', hi: 'रिपेयर बंद / पूर्ण', icon: CheckCircle2 },
}

export function getStageLabel(stage: LifecycleStage, lang: 'en' | 'hi'): string {
  return lang === 'hi' ? STAGE_META[stage].hi : STAGE_META[stage].en
}

interface RepairTimelineProps {
  currentStage: LifecycleStage
  history: StatusHistoryEntry[]
  canUpdate?: boolean
  actorRole?: ActorRole
  allowedStages?: readonly LifecycleStage[]
  onUpdateStage?: (stage: LifecycleStage, note: string) => Promise<void>
}

export function RepairTimeline({
  currentStage,
  history,
  canUpdate = false,
  allowedStages = LIFECYCLE_STAGES,
  onUpdateStage,
}: RepairTimelineProps) {
  const { lang } = useLanguage()
  const activeIdx = getStageIndex(currentStage)

  const [selectedStage, setSelectedStage] = useState<LifecycleStage>(currentStage)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const latestByStage = new Map<LifecycleStage, StatusHistoryEntry>()
  for (const h of history) {
    latestByStage.set(h.stage, h)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!onUpdateStage) return
    setBusy(true)
    try {
      await onUpdateStage(selectedStage, note)
      setNote('')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
        <div>
          <h2 className="text-base font-bold text-[var(--text-primary)] sm:text-lg">
            {lang === 'hi' ? 'लाइव रिपेयर ट्रैकिंग टाइमलाइन' : 'Live Repair Tracking Timeline'}
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            {lang === 'hi'
              ? 'हर चरण समय (timestamp) और उपयोगकर्ता के साथ दर्ज होता है।'
              : 'Every stage update is recorded dynamically with timestamps.'}
          </p>
        </div>
        <Badge tone={currentStage === 'closed' ? 'emerald' : 'blue'}>
          <Clock className="h-3.5 w-3.5" />
          {getStageLabel(currentStage, lang)}
        </Badge>
      </div>

      {/* 7-Stage Vertical Stepper */}
      <ol className="relative space-y-3">
        {LIFECYCLE_STAGES.map((stage, idx) => {
          const meta = STAGE_META[stage]
          const Icon = meta.icon
          const done = idx < activeIdx || (idx === activeIdx && stage === 'closed')
          const active = idx === activeIdx && stage !== 'closed'
          const log = latestByStage.get(stage)

          return (
            <li key={stage} className="relative flex items-start gap-3.5">
              {idx < LIFECYCLE_STAGES.length - 1 && (
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute top-9 left-4 h-[calc(100%-0.5rem)] w-0.5',
                    idx < activeIdx ? 'bg-[var(--primary)]' : 'bg-[var(--border)]',
                  )}
                />
              )}

              <div
                className={cn(
                  'relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 transition-all',
                  done && 'border-[var(--primary)] bg-[var(--primary)] text-white',
                  active &&
                    'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary-ink)] ring-4 ring-[var(--primary-soft)]',
                  !done &&
                    !active &&
                    'border-[var(--border)] bg-[var(--surface-secondary)] text-[var(--text-muted)]',
                )}
              >
                <Icon className="h-4 w-4" />
              </div>

              <div className="min-w-0 flex-1 pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p
                    className={cn(
                      'text-sm font-bold',
                      done || active
                        ? 'text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)]',
                    )}
                  >
                    {lang === 'hi' ? meta.hi : meta.en}
                  </p>
                  {log && (
                    <span className="text-[11px] font-medium text-[var(--text-muted)]">
                      {formatDateTime(log.createdAt, lang)}
                    </span>
                  )}
                </div>
                {log ? (
                  <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {log.note && <span>{log.note} · </span>}
                    <span className="font-semibold text-[var(--primary-ink)]">{log.actorName}</span>
                  </p>
                ) : (
                  <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    {lang === 'hi' ? 'प्रतीक्षित' : 'Pending'}
                  </p>
                )}
              </div>
            </li>
          )
        })}
      </ol>

      {/* Interactive Status Update Form */}
      {canUpdate && onUpdateStage && (
        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)] p-4"
        >
          <p className="text-xs font-bold tracking-wide text-[var(--text-secondary)] uppercase">
            {lang === 'hi' ? 'स्टेटस अपडेट जोड़ें' : 'Post Status Update'}
          </p>
          <div className="grid gap-3 sm:grid-cols-12">
            <select
              value={selectedStage}
              onChange={(e) => setSelectedStage(e.target.value as LifecycleStage)}
              className="min-h-10 rounded-xl border border-[var(--border)] bg-[var(--surface-input)] px-3 text-sm font-medium text-[var(--text-primary)] sm:col-span-5"
            >
              {allowedStages.map((s) => (
                <option key={s} value={s}>
                  {getStageLabel(s, lang)}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                lang === 'hi'
                  ? 'छोटा अपडेट नोट (जैसे: डिस्प्ले फिट हो गया)...'
                  : 'Short update note (e.g. Display replaced, testing)...'
              }
              className="min-h-10 rounded-xl border border-[var(--border)] bg-[var(--surface-input)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] sm:col-span-5"
            />
            <Button
              type="submit"
              size="sm"
              variant="primary"
              loading={busy}
              icon={<Send className="h-3.5 w-3.5" />}
              className="sm:col-span-2"
            >
              {lang === 'hi' ? 'अपडेट' : 'Update'}
            </Button>
          </div>
        </form>
      )}
    </Card>
  )
}
