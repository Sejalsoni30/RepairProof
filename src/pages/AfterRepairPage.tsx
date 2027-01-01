import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  GitCompareArrows,
  Info,
  PenTool,
  Save,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CheckStatusBadge, ComparisonStatusBadge } from '../components/records/StatusBadge'
import { EvidenceManager } from '../components/repair/EvidenceManager'
import { HardwareChecklistStep } from '../components/repair/HardwareChecklistStep'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { TextAreaField } from '../components/ui/Input'
import { HARDWARE_TESTS } from '../constants/hardwareTests'
import { useToast } from '../hooks/useToast'
import { useLanguage } from '../i18n/LanguageContext'
import { cn } from '../lib/cn'
import { buildComparisonSummary } from '../lib/comparison'
import { getAttachmentsByRecord, getRecordById, saveRecord } from '../lib/db'
import { appendStatusEvent } from '../lib/lifecycle'
import type { DamageAttachment, HardwareChecklistMap, RepairRecord } from '../types/repair'

export function AfterRepairPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { lang, t } = useLanguage()
  const { showToast } = useToast()

  const [record, setRecord] = useState<RepairRecord | null>(null)
  const [attachments, setAttachments] = useState<DamageAttachment[]>([])
  const [afterHardware, setAfterHardware] = useState<HardwareChecklistMap | null>(null)
  const [afterNotes, setAfterNotes] = useState('')
  const [viewMode, setViewMode] = useState<'checklist' | 'compare'>('checklist')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!id) return
    let mounted = true
    void Promise.all([getRecordById(id), getAttachmentsByRecord(id)])
      .then(([rec, atts]) => {
        if (!mounted) return
        if (rec) {
          setRecord(rec)
          setAfterHardware(rec.afterHardware)
          setAfterNotes(rec.afterNotes || '')
          if (rec.status === 'completed') {
            setViewMode('compare')
          }
        }
        setAttachments(atts)
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [id])

  const summary = useMemo(() => {
    if (!record || !afterHardware) return null
    return buildComparisonSummary(record.beforeHardware, afterHardware)
  }, [record, afterHardware])

  const handleAfterChange = (nextMap: HardwareChecklistMap) => {
    setAfterHardware(nextMap)
    if (record) {
      void saveRecord({ ...record, afterHardware: nextMap, afterNotes })
    }
  }

  const handleSaveProgress = async () => {
    if (!record || !afterHardware) return
    setSaving(true)
    try {
      const saved = await saveRecord({ ...record, afterHardware, afterNotes })
      setRecord(saved)
      showToast(t.common.saved, 'info')
    } finally {
      setSaving(false)
    }
  }

  const handleCompleteComparison = async () => {
    if (!record || !afterHardware) return
    setSaving(true)
    try {
      let next: RepairRecord = {
        ...record,
        afterHardware,
        afterNotes,
      }
      next = appendStatusEvent(
        next,
        'after_completed',
        'After-repair 12-point inspection compared with before record',
        'customer',
        record.device.ownerName || 'Customer',
      )
      next = appendStatusEvent(
        next,
        'closed',
        'Final comparison saved and repair record closed',
        'system',
        'RepairProof',
      )
      next.status = 'completed'
      next.completedAt = new Date().toISOString()

      const saved = await saveRecord(next)
      setRecord(saved)
      showToast(t.after.completedToast, 'success')
      navigate(`/repair/${saved.id}`)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16">
        <Card className="py-12 text-center text-sm text-[var(--text-muted)]">
          {t.common.loading}
        </Card>
      </div>
    )
  }

  if (!record || !afterHardware || !summary) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={<GitCompareArrows className="h-6 w-6" />}
          title={t.detail.notFoundTitle}
          description={t.detail.notFoundDesc}
          action={
            <Button variant="primary" onClick={() => navigate('/records')}>
              {t.detail.backToRecords}
            </Button>
          }
        />
      </div>
    )
  }

  if (record.status === 'draft') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={<AlertTriangle className="h-6 w-6" />}
          title={t.after.recordNotReadyTitle}
          description={t.after.recordNotReadyDesc}
          action={
            <Link to={`/repair/${record.id}/sign`}>
              <Button variant="primary" icon={<PenTool className="h-4 w-4" />}>
                {t.after.goSignBtn}
              </Button>
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {t.after.title}
            </h1>
            <Badge tone="navy">{record.recordCode}</Badge>
            <Badge tone="slate">v{record.version}</Badge>
            {record.isDemo && <Badge tone="cyan">{t.common.demoBadge}</Badge>}
          </div>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {record.device.brand} {record.device.model} — {t.after.subtitle}
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setViewMode('checklist')}
            className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
              viewMode === 'checklist'
                ? 'bg-[var(--primary)] text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            1. {t.wizard.stepLabels[1]}
          </button>
          <button
            type="button"
            onClick={() => setViewMode('compare')}
            className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
              viewMode === 'compare'
                ? 'bg-[var(--primary)] text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            2. {t.after.colDiff}
          </button>
        </div>
      </div>

      {/* Neutrality Banner */}
      <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-[var(--primary-soft-border)] bg-[var(--primary-soft)] px-4 py-3 text-xs leading-relaxed text-[var(--text-primary)] sm:text-sm">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--primary-ink)]" />
        <span>{t.comparison.neutralBanner}</span>
      </div>

      {viewMode === 'checklist' ? (
        <HardwareChecklistStep
          mode="after"
          values={afterHardware}
          referenceBefore={record.beforeHardware}
          onChange={handleAfterChange}
          onBack={() => navigate(`/repair/${record.id}`)}
          onFinish={() => {
            setViewMode('compare')
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
        />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card className="border-[var(--success-border)] bg-[var(--success-bg)] p-4 sm:p-5">
              <p className="text-2xl font-extrabold tabular-nums text-[var(--success)] sm:text-3xl">
                {summary.noChange}
              </p>
              <p className="mt-1 text-xs font-bold text-[var(--text-primary)] sm:text-sm">
                {t.comparison.no_change}
              </p>
            </Card>
            <Card className="border-[var(--primary-soft-border)] bg-[var(--primary-soft)] p-4 sm:p-5">
              <p className="text-2xl font-extrabold tabular-nums text-[var(--primary-ink)] sm:text-3xl">
                {summary.issueResolved}
              </p>
              <p className="mt-1 text-xs font-bold text-[var(--text-primary)] sm:text-sm">
                {t.comparison.issue_resolved}
              </p>
            </Card>
            <Card className="border-[var(--orange-border)] bg-[var(--orange-bg)] p-4 sm:p-5">
              <p className="text-2xl font-extrabold tabular-nums text-[var(--orange)] sm:text-3xl">
                {summary.newIssueDetected}
              </p>
              <p className="mt-1 text-xs font-bold text-[var(--text-primary)] sm:text-sm">
                {t.comparison.new_issue_detected}
              </p>
            </Card>
            <Card className="border-[var(--border)] bg-[var(--surface-secondary)] p-4 sm:p-5">
              <p className="text-2xl font-extrabold tabular-nums text-[var(--text-primary)] sm:text-3xl">
                {summary.unableToTest}
              </p>
              <p className="mt-1 text-xs font-bold text-[var(--text-secondary)] sm:text-sm">
                {t.comparison.unable_to_test}
              </p>
            </Card>
          </div>

          <Card className="overflow-hidden p-0">
            <div className="border-b border-[var(--border)] px-5 py-4 sm:px-6">
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                {t.after.compareTableTitle}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] sm:text-sm">
                {t.after.summarySubtitle}
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="bg-[var(--surface-secondary)] text-xs font-bold text-[var(--text-secondary)] uppercase">
                  <tr>
                    <th className="px-5 py-3">{t.after.colCheck}</th>
                    <th className="px-4 py-3">{t.after.colBefore}</th>
                    <th className="px-4 py-3">{t.after.colAfter}</th>
                    <th className="px-4 py-3">{t.after.colDiff}</th>
                    <th className="px-4 py-3">{t.after.colNotes}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {HARDWARE_TESTS.map((test, idx) => {
                    const row = summary.rows[idx]
                    return (
                      <tr
                        key={test.id}
                        className={cn(
                          'align-top transition',
                          row.result === 'new_issue_detected' &&
                            'border-l-4 border-l-[var(--orange)] bg-[var(--orange-bg)]',
                          row.result === 'issue_resolved' &&
                            'border-l-4 border-l-[var(--primary)] bg-[var(--primary-soft)]',
                        )}
                      >
                        <td className="px-5 py-3.5">
                          <p className="font-bold text-[var(--text-primary)]">
                            {lang === 'hi' ? test.hi.label : test.en.label}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            {lang === 'hi' ? test.en.label : test.hi.label}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <CheckStatusBadge status={row.before.status} />
                          {row.before.measuredValue && (
                            <p className="mt-1 text-xs font-medium text-[var(--text-secondary)]">
                              {row.before.measuredValue}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <CheckStatusBadge status={row.after.status} />
                          {row.after.measuredValue && (
                            <p className="mt-1 text-xs font-medium text-[var(--text-secondary)]">
                              {row.after.measuredValue}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <ComparisonStatusBadge result={row.result} />
                        </td>
                        <td className="px-4 py-3.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {row.after.status === 'skipped'
                            ? row.after.skipReason || '—'
                            : row.after.notes || row.before.notes || '—'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="space-y-3">
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              {lang === 'hi' ? 'रिपेयर के बाद के साक्ष्य फोटो' : 'After-Repair Evidence Photos'}
            </h2>
            <EvidenceManager
              recordId={record.id}
              phase="after"
              uploadedBy="customer"
              items={attachments}
              onChange={setAttachments}
            />
          </Card>

          <Card className="space-y-4">
            <TextAreaField
              label={t.after.overallNotesLabel}
              placeholder={t.after.overallNotesPlaceholder}
              rows={3}
              value={afterNotes}
              onChange={(e) => setAfterNotes(e.target.value)}
            />
            <p className="rounded-xl bg-[var(--surface-secondary)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              {t.after.neutralFooterNote}
            </p>
          </Card>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              variant="secondary"
              icon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => setViewMode('checklist')}
            >
              {t.common.back}
            </Button>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                variant="outline"
                loading={saving}
                icon={<Save className="h-4 w-4" />}
                onClick={() => void handleSaveProgress()}
              >
                {t.after.saveDraftBtn}
              </Button>
              <Link to={`/repair/${record.id}`}>
                <Button variant="ghost" icon={<FileText className="h-4 w-4" />}>
                  {t.after.viewReportBtn}
                </Button>
              </Link>
              <Button
                size="lg"
                variant="primary"
                loading={saving}
                icon={<CheckCircle2 className="h-4 w-4" />}
                onClick={() => void handleCompleteComparison()}
              >
                {t.after.completeBtn}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
