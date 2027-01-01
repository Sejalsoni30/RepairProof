import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileEdit,
  FileText,
  GitCompareArrows,
  Info,
  PenTool,
  Printer,
  QrCode,
  Receipt,
  Share2,
  Trash2,
  XCircle,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  CheckStatusBadge,
  ComparisonStatusBadge,
  RecordStatusBadge,
} from '../components/records/StatusBadge'
import { EvidenceManager } from '../components/repair/EvidenceManager'
import { PrintReportView } from '../components/repair/PrintReportView'
import { CustomerFeedbackPanel } from '../components/repair/CustomerFeedbackPanel'
import { DamageMapper } from '../components/repair/DamageMapper'
import { RepairTimeline } from '../components/repair/RepairTimeline'
import { ReplacementPartsPanel } from '../components/repair/ReplacementPartsPanel'
import { ShareInviteModal } from '../components/repair/ShareInviteModal'
import { VersionHistoryPanel } from '../components/repair/VersionHistoryPanel'
import { WarrantyPanel } from '../components/repair/WarrantyPanel'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { Modal } from '../components/ui/Modal'
import { HARDWARE_TESTS } from '../constants/hardwareTests'
import { useToast } from '../hooks/useToast'
import { useLanguage } from '../i18n/LanguageContext'
import { downloadBackupJson } from '../lib/backup'
import { cn } from '../lib/cn'
import { buildComparisonSummary } from '../lib/comparison'
import { subscribeToRecordRealtime } from '../lib/dataService'
import { deleteRecordAndAttachments, getAttachmentsByRecord, getRecordById, saveRecord } from '../lib/db'
import { formatDateTime, formatINR, maskImei } from '../lib/format'
import { blobToDataUrl, isVideoMimeType } from '../lib/imageUtils'
import { appendStatusEvent, createNewRecordVersion, isRecordLocked } from '../lib/lifecycle'
import type { DamageAttachment, EstimateApprovalStatus, LifecycleStage, RepairRecord } from '../types/repair'

async function fetchRecordBundle(recordId: string) {
  const [rec, atts] = await Promise.all([getRecordById(recordId), getAttachmentsByRecord(recordId)])
  const imageAtts = atts.filter((att) => !att.mimeType.startsWith('video/'))
  const pairs = await Promise.all(
    imageAtts.map(async (att) => [att.id, await blobToDataUrl(att.blob)] as const),
  )
  return {
    rec: rec ?? null,
    atts,
    previews: Object.fromEntries(pairs) as Record<string, string>,
  }
}

export function RecordDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { lang, t } = useLanguage()
  const { showToast } = useToast()

  const [record, setRecord] = useState<RepairRecord | null>(null)
  const [attachments, setAttachments] = useState<DamageAttachment[]>([])
  const [photoPreviews, setPhotoPreviews] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [pdfBusy, setPdfBusy] = useState(false)
  const [shareBusy, setShareBusy] = useState(false)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [approvalNote, setApprovalNote] = useState('')
  const [approvalBusy, setApprovalBusy] = useState(false)

  useEffect(() => {
    if (!id) return
    let cancelled = false
    const sync = () => {
      void fetchRecordBundle(id).then((bundle) => {
        if (cancelled) return
        setRecord(bundle.rec)
        setAttachments(bundle.atts)
        setPhotoPreviews(bundle.previews)
        setLoading(false)
      })
    }
    sync()
    const unsub = subscribeToRecordRealtime(id, sync)
    return () => {
      cancelled = true
      unsub()
    }
  }, [id])

  const hasAfter = useMemo(() => {
    if (!record) return false
    return Object.values(record.afterHardware).some((e) => e.status !== null)
  }, [record])

  const comparison = useMemo(() => {
    if (!record) return null
    return buildComparisonSummary(record.beforeHardware, record.afterHardware)
  }, [record])

  const locked = record ? isRecordLocked(record) : false

  const handlePatchRecord = async (patch: Partial<RepairRecord>) => {
    if (!record) return
    const saved = await saveRecord({ ...record, ...patch })
    setRecord(saved)
  }

  const handleTimelineUpdate = async (stage: LifecycleStage, note: string) => {
    if (!record) return
    const next = appendStatusEvent(
      record,
      stage,
      note || `Updated to ${stage}`,
      'customer',
      record.device.ownerName || 'Customer',
    )
    const saved = await saveRecord(next)
    setRecord(saved)
    showToast(lang === 'hi' ? 'टाइमलाइन अपडेट हुई' : 'Timeline updated', 'success')
  }

  const handleCreateNewVersion = async (reason: string, actorName: string) => {
    if (!record) return
    const revised = createNewRecordVersion(record, reason, 'customer', actorName)
    const saved = await saveRecord(revised)
    setRecord(saved)
    showToast(
      lang === 'hi'
        ? `नया वर्ज़न v${saved.version} तैयार हुआ — पिछला स्नैपशॉट सुरक्षित है`
        : `Created v${saved.version} — previous acknowledged version preserved`,
      'success',
    )
  }

  const handleEstimateDecision = async (decision: EstimateApprovalStatus) => {
    if (!record) return
    setApprovalBusy(true)
    try {
      const now = new Date().toISOString()
      const labelMap: Record<EstimateApprovalStatus, string> = {
        pending: 'Pending approval',
        approved: `Customer approved estimate (${formatINR(record.repair.estimatedCost)})`,
        changes_requested: 'Customer requested changes on repair estimate',
        declined: 'Customer declined repair estimate',
      }
      const noteText = approvalNote.trim()
        ? `${labelMap[decision]} — ${approvalNote.trim()}`
        : labelMap[decision]

      const withHistory = appendStatusEvent(
        {
          ...record,
          repair: {
            ...record.repair,
            estimateApproval: {
              status: decision,
              respondedAt: now,
              customerNote: approvalNote.trim(),
            },
          },
        },
        record.lifecycleStage,
        noteText,
        'customer',
        record.device.ownerName || 'Customer',
      )

      const saved = await saveRecord(withHistory)
      setRecord(saved)
      setApprovalNote('')
      showToast(
        lang === 'hi' ? 'अनुमान निर्णय दर्ज किया गया' : 'Estimate approval status recorded',
        decision === 'approved' ? 'success' : 'info',
      )
    } finally {
      setApprovalBusy(false)
    }
  }

  const handleDownloadPdf = async () => {
    if (!record) return
    setPdfBusy(true)
    try {
      const { downloadRepairPdf } = await import('../lib/pdfGenerator')
      const { fileName } = await downloadRepairPdf(record, attachments)
      showToast(`${t.detail.pdfDownloadedToast}: ${fileName}`, 'success')
    } catch {
      showToast(t.detail.pdfErrorToast, 'error')
    } finally {
      setPdfBusy(false)
    }
  }

  const handleSharePdf = async () => {
    if (!record) return
    setShareBusy(true)
    try {
      const { shareRepairPdf } = await import('../lib/pdfGenerator')
      const result = await shareRepairPdf(record, attachments)
      if (result.status === 'shared') showToast(t.detail.pdfSharedToast, 'success')
      else if (result.status === 'cancelled') showToast(t.detail.pdfShareCancelled, 'info')
      else if (result.status === 'unsupported') showToast(t.detail.pdfShareUnsupported, 'warning')
      else showToast(t.detail.pdfShareError, 'error')
    } finally {
      setShareBusy(false)
    }
  }

  const handleExportSingle = async () => {
    if (!record) return
    const { fileName } = await downloadBackupJson(record)
    showToast(`${t.records.exportSuccessToast}: ${fileName}`, 'success')
  }

  const handleDelete = async () => {
    if (!record) return
    await deleteRecordAndAttachments(record.id)
    setDeleteOpen(false)
    showToast(t.records.deletedToast, 'success')
    navigate('/records')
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

  if (!record || !comparison) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title={t.detail.notFoundTitle}
          description={t.detail.notFoundDesc}
          action={
            <Link to="/records">
              <Button variant="primary">{t.detail.backToRecords}</Button>
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <>
      <PrintReportView
        record={record}
        photoPreviews={photoPreviews}
        videoAttachments={attachments.filter((a) => isVideoMimeType(a.mimeType))}
      />

      <div className="no-print mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
        <Link
          to="/records"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.detail.backToRecords}
        </Link>

        {/* Top Header Card */}
        <Card className="mb-6 space-y-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm font-extrabold text-[var(--text-primary)]">
                  {record.recordCode}
                </span>
                <RecordStatusBadge status={record.status} />
                <Badge tone="navy">v{record.version}</Badge>
                {record.isDemo && <Badge tone="cyan">{t.common.demoBadge}</Badge>}
              </div>
              <h1 className="text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
                {[record.device.brand, record.device.model].filter(Boolean).join(' ') ||
                  t.detail.title}
              </h1>
              <p className="text-sm text-[var(--text-secondary)]">
                {record.repair.shopName || t.common.notRecorded}
                {record.device.ownerName ? ` · ${record.device.ownerName}` : ''}
                {record.repair.expectedCompletionDate
                  ? ` · ETA: ${record.repair.expectedCompletionDate}`
                  : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="navy"
                icon={<QrCode className="h-4 w-4" />}
                onClick={() => setInviteOpen(true)}
              >
                {lang === 'hi' ? 'शॉप के साथ साझा करें' : 'Share with Shop'}
              </Button>
              <Button
                size="sm"
                variant="primary"
                loading={pdfBusy}
                icon={<Download className="h-4 w-4" />}
                onClick={() => void handleDownloadPdf()}
              >
                {pdfBusy ? t.detail.pdfGenerating : t.common.downloadPdf}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                loading={shareBusy}
                icon={<Share2 className="h-4 w-4" />}
                onClick={() => void handleSharePdf()}
              >
                {t.common.sharePdf}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                icon={<Printer className="h-4 w-4" />}
                onClick={() => window.print()}
              >
                {t.common.printPdf}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                icon={<FileText className="h-4 w-4" />}
                onClick={() => void handleExportSingle()}
              >
                JSON
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
            <div className="flex flex-wrap items-center gap-2">
              {!locked && (
                <>
                  <Link to={`/repair/${record.id}/before`}>
                    <Button size="sm" variant="outline" icon={<FileEdit className="h-4 w-4" />}>
                      {t.detail.editDraft}
                    </Button>
                  </Link>
                  <Link to={`/repair/${record.id}/sign`}>
                    <Button size="sm" variant="navy" icon={<PenTool className="h-4 w-4" />}>
                      {t.detail.signNow}
                    </Button>
                  </Link>
                </>
              )}
              {record.status === 'before_signed' && (
                <Link to={`/repair/${record.id}/after`}>
                  <Button
                    size="sm"
                    variant="primary"
                    icon={<GitCompareArrows className="h-4 w-4" />}
                  >
                    {t.detail.startAfter}
                  </Button>
                </Link>
              )}
              {record.status === 'completed' && (
                <Link to={`/repair/${record.id}/after`}>
                  <Button
                    size="sm"
                    variant="outline"
                    icon={<GitCompareArrows className="h-4 w-4" />}
                  >
                    {t.detail.continueAfter}
                  </Button>
                </Link>
              )}
            </div>

            <Button
              size="sm"
              variant="ghost"
              className="text-[var(--danger)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger)]"
              icon={<Trash2 className="h-4 w-4" />}
              onClick={() => setDeleteOpen(true)}
            >
              {t.detail.deleteRecord}
            </Button>
          </div>
        </Card>

        {record.isDemo && (
          <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-3 text-xs font-medium text-[var(--text-primary)] sm:text-sm">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
            <span>{t.common.demoRecordNotice}</span>
          </div>
        )}

        {/* Live Repair Tracking Timeline + Device & Shop Grid */}
        <div className="mb-6 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <RepairTimeline
              currentStage={record.lifecycleStage}
              history={record.statusHistory}
              canUpdate
              actorRole="customer"
              onUpdateStage={handleTimelineUpdate}
            />
          </div>

          <div className="space-y-5 lg:col-span-7">
            <Card className="space-y-3">
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                {t.wizard.review.deviceSummary}
              </h2>
              <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-xs text-[var(--text-muted)]">{t.wizard.device.brand}</dt>
                  <dd className="font-semibold text-[var(--text-primary)]">
                    {record.device.brand || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--text-muted)]">{t.wizard.device.model}</dt>
                  <dd className="font-semibold text-[var(--text-primary)]">
                    {record.device.model || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--text-muted)]">
                    {t.wizard.device.androidVersion}
                  </dt>
                  <dd className="font-semibold text-[var(--text-primary)]">
                    {record.device.androidVersion || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--text-muted)]">{t.wizard.device.ownerName}</dt>
                  <dd className="font-semibold text-[var(--text-primary)]">
                    {record.device.ownerName || '—'}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-xs text-[var(--text-muted)]">IMEI</dt>
                  <dd className="font-semibold text-[var(--text-primary)]">
                    {record.device.imeiEnabled && record.device.imei
                      ? maskImei(record.device.imei)
                      : t.common.noneReported}
                  </dd>
                </div>
              </dl>
            </Card>

            <Card className="space-y-3">
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                {t.detail.repairSectionTitle}
              </h2>
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-[var(--text-muted)]">{t.wizard.shop.shopName}</dt>
                  <dd className="font-semibold text-[var(--text-primary)]">
                    {record.repair.shopName || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--text-muted)]">
                    {t.wizard.shop.technicianName}
                  </dt>
                  <dd className="font-medium text-[var(--text-secondary)]">
                    {record.repair.technicianName || '—'}
                  </dd>
                </div>
                {record.repair.shopPhone && (
                  <div>
                    <dt className="text-xs text-[var(--text-muted)]">Phone</dt>
                    <dd className="font-medium text-[var(--text-secondary)]">
                      {record.repair.shopPhone}
                    </dd>
                  </div>
                )}
                {record.repair.expectedCompletionDate && (
                  <div>
                    <dt className="text-xs text-[var(--text-muted)]">Expected Completion</dt>
                    <dd className="font-medium text-[var(--text-secondary)]">
                      {record.repair.expectedCompletionDate}
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="text-xs text-[var(--text-muted)]">
                    {t.wizard.shop.estimatedCost}
                  </dt>
                  <dd className="font-extrabold tabular-nums text-[var(--text-primary)]">
                    {formatINR(record.repair.estimatedCost)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--text-muted)]">
                    {t.wizard.shop.reportedIssue}
                  </dt>
                  <dd className="font-medium text-[var(--text-secondary)]">
                    {record.repair.reportedIssue || '—'}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-[var(--text-muted)]">
                    {t.wizard.shop.proposedRepair}
                  </dt>
                  <dd className="font-medium text-[var(--text-secondary)]">
                    {record.repair.proposedRepair || '—'}
                  </dd>
                </div>
                {record.repair.initialInspectionNotes && (
                  <div className="rounded-xl bg-[var(--surface-secondary)] p-3 sm:col-span-2">
                    <dt className="text-xs font-bold text-[var(--text-secondary)]">
                      Shop Inspection Notes
                    </dt>
                    <dd className="mt-0.5 text-xs text-[var(--text-primary)]">
                      {record.repair.initialInspectionNotes}
                    </dd>
                  </div>
                )}
                {record.repair.shopDamageObservations && (
                  <div className="rounded-xl bg-[var(--surface-secondary)] p-3 sm:col-span-2">
                    <dt className="text-xs font-bold text-[var(--text-secondary)]">
                      Shop Damage Observations
                    </dt>
                    <dd className="mt-0.5 text-xs text-[var(--text-primary)]">
                      {record.repair.shopDamageObservations}
                    </dd>
                  </div>
                )}
              </dl>
            </Card>
          </div>
        </div>

        {/* Itemized Repair Estimate & Customer Approval */}
        <Card className="mb-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] pb-3">
            <div className="flex items-start gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-ink)]">
                <Receipt className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  {lang === 'hi'
                    ? 'अनुमान बिल और ग्राहक स्वीकृति'
                    : 'Repair Estimate & Customer Approval'}
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  {lang === 'hi'
                    ? 'कुल अनुमानित खर्च की समीक्षा करें और अपनी सहमति दर्ज करें।'
                    : 'Review the itemized quote breakdown and record explicit customer approval.'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge
                tone={
                  record.repair.estimateApproval?.status === 'approved'
                    ? 'emerald'
                    : record.repair.estimateApproval?.status === 'changes_requested'
                      ? 'amber'
                      : record.repair.estimateApproval?.status === 'declined'
                        ? 'orange'
                        : 'blue'
                }
              >
                {record.repair.estimateApproval?.status === 'approved'
                  ? lang === 'hi'
                    ? 'ग्राहक द्वारा स्वीकृत'
                    : 'Approved by Customer'
                  : record.repair.estimateApproval?.status === 'changes_requested'
                    ? lang === 'hi'
                      ? 'बदलाव का अनुरोध'
                      : 'Changes Requested'
                    : record.repair.estimateApproval?.status === 'declined'
                      ? lang === 'hi'
                        ? 'अस्वीकृत'
                        : 'Declined'
                      : lang === 'hi'
                        ? 'स्वीकृति लंबित'
                        : 'Pending Customer Approval'}
              </Badge>
              <span className="text-sm font-extrabold tabular-nums text-[var(--text-primary)]">
                {formatINR(record.repair.estimatedCost)}
              </span>
            </div>
          </div>

          {(record.repair.estimateItems?.length ?? 0) > 0 && (
            <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--surface-secondary)] font-bold text-[var(--text-secondary)] uppercase">
                  <tr>
                    <th className="px-4 py-2.5">{lang === 'hi' ? 'विवरण' : 'Item'}</th>
                    <th className="px-4 py-2.5">{lang === 'hi' ? 'प्रकार' : 'Category'}</th>
                    <th className="px-4 py-2.5 text-right">{lang === 'hi' ? 'मात्रा' : 'Qty'}</th>
                    <th className="px-4 py-2.5 text-right">{lang === 'hi' ? 'राशि' : 'Line Total'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {record.repair.estimateItems?.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-2.5 font-semibold text-[var(--text-primary)]">
                        {item.description}
                      </td>
                      <td className="px-4 py-2.5 uppercase text-[var(--text-muted)]">
                        {item.category}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-[var(--text-secondary)]">
                        {item.qty} × {formatINR(String(item.unitCost))}
                      </td>
                      <td className="px-4 py-2.5 text-right font-bold tabular-nums text-[var(--text-primary)]">
                        {formatINR(String(item.qty * item.unitCost))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {record.repair.estimateApproval?.respondedAt && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
              <strong>{lang === 'hi' ? 'निर्णय समय' : 'Recorded'}:</strong>{' '}
              {formatDateTime(record.repair.estimateApproval.respondedAt, lang)}
              {record.repair.estimateApproval.customerNote && (
                <span> — {record.repair.estimateApproval.customerNote}</span>
              )}
            </div>
          )}

          <div className="flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3.5 sm:flex-row sm:items-center">
            <input
              type="text"
              value={approvalNote}
              onChange={(e) => setApprovalNote(e.target.value)}
              placeholder={
                lang === 'hi'
                  ? 'वैकल्पिक टिप्पणी (जैसे: कृपया केवल असली पार्ट लगाएं)...'
                  : 'Optional approval note (e.g. Proceed up to ₹3,500)...'
              }
              className="min-h-10 flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-input)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)]"
            />
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="primary"
                loading={approvalBusy}
                icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                onClick={() => void handleEstimateDecision('approved')}
              >
                {lang === 'hi' ? 'अनुमान स्वीकार करें' : 'Approve Estimate'}
              </Button>
              <Button
                size="sm"
                variant="outline"
                loading={approvalBusy}
                onClick={() => void handleEstimateDecision('changes_requested')}
              >
                {lang === 'hi' ? 'बदलाव पूछें' : 'Request Changes'}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                loading={approvalBusy}
                icon={<XCircle className="h-3.5 w-3.5" />}
                onClick={() => void handleEstimateDecision('declined')}
              >
                {lang === 'hi' ? 'अस्वीकार' : 'Decline'}
              </Button>
            </div>
          </div>
        </Card>

        {/* Comparison Summary Cards */}
        {hasAfter && (
          <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card className="border-[var(--success-border)] bg-[var(--success-bg)] p-4">
              <p className="text-2xl font-extrabold tabular-nums text-[var(--success)]">
                {comparison.noChange}
              </p>
              <p className="text-xs font-bold text-[var(--text-primary)]">
                {t.comparison.no_change}
              </p>
            </Card>
            <Card className="border-[var(--primary-soft-border)] bg-[var(--primary-soft)] p-4">
              <p className="text-2xl font-extrabold tabular-nums text-[var(--primary-ink)]">
                {comparison.issueResolved}
              </p>
              <p className="text-xs font-bold text-[var(--text-primary)]">
                {t.comparison.issue_resolved}
              </p>
            </Card>
            <Card className="border-[var(--orange-border)] bg-[var(--orange-bg)] p-4">
              <p className="text-2xl font-extrabold tabular-nums text-[var(--orange)]">
                {comparison.newIssueDetected}
              </p>
              <p className="text-xs font-bold text-[var(--text-primary)]">
                {t.comparison.new_issue_detected}
              </p>
            </Card>
            <Card className="border-[var(--border)] bg-[var(--surface-secondary)] p-4">
              <p className="text-2xl font-extrabold tabular-nums text-[var(--text-primary)]">
                {comparison.unableToTest}
              </p>
              <p className="text-xs font-bold text-[var(--text-secondary)]">
                {t.comparison.unable_to_test}
              </p>
            </Card>
          </div>
        )}

        {/* Hardware Checklist & Comparison Table */}
        <Card className="mb-6 overflow-hidden p-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-5 py-4 sm:px-6">
            <h2 className="text-base font-bold text-[var(--text-primary)] sm:text-lg">
              {hasAfter ? t.detail.comparisonSectionTitle : t.detail.beforeSectionTitle}
            </h2>
            <Badge tone="cyan">{t.common.userReportedBadge}</Badge>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-[var(--surface-secondary)] text-xs font-bold text-[var(--text-secondary)] uppercase">
                <tr>
                  <th className="px-5 py-3">{t.after.colCheck}</th>
                  <th className="px-4 py-3">{t.after.colBefore}</th>
                  {hasAfter && <th className="px-4 py-3">{t.after.colAfter}</th>}
                  {hasAfter && <th className="px-4 py-3">{t.after.colDiff}</th>}
                  <th className="px-4 py-3">{t.after.colNotes}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {HARDWARE_TESTS.map((test, idx) => {
                  const row = comparison.rows[idx]
                  return (
                    <tr
                      key={test.id}
                      className={cn(
                        'align-top transition-colors hover:bg-[var(--surface-secondary)]/60',
                        hasAfter &&
                          row.result === 'new_issue_detected' &&
                          'border-l-4 border-l-[var(--orange)] bg-[var(--orange-bg)]',
                        hasAfter &&
                          row.result === 'issue_resolved' &&
                          'border-l-4 border-l-[var(--primary)] bg-[var(--primary-soft)]',
                      )}
                    >
                      <td className="px-5 py-3 font-bold text-[var(--text-primary)]">
                        {lang === 'hi' ? test.hi.label : test.en.label}
                      </td>
                      <td className="px-4 py-3">
                        <CheckStatusBadge status={row.before.status} />
                        {row.before.measuredValue && (
                          <p className="mt-1 text-xs text-[var(--text-secondary)]">
                            {row.before.measuredValue}
                          </p>
                        )}
                      </td>
                      {hasAfter && (
                        <td className="px-4 py-3">
                          <CheckStatusBadge status={row.after.status} />
                          {row.after.measuredValue && (
                            <p className="mt-1 text-xs text-[var(--text-secondary)]">
                              {row.after.measuredValue}
                            </p>
                          )}
                        </td>
                      )}
                      {hasAfter && (
                        <td className="px-4 py-3">
                          <ComparisonStatusBadge result={row.result} />
                        </td>
                      )}
                      <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">
                        {[
                          row.before.status === 'skipped'
                            ? row.before.skipReason
                            : row.before.notes,
                          row.after.status === 'skipped' ? row.after.skipReason : row.after.notes,
                        ]
                          .filter(Boolean)
                          .join(' · ') || '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {record.afterNotes && (
            <div className="border-t border-[var(--border)] bg-[var(--surface-secondary)] px-5 py-3.5 text-xs text-[var(--text-secondary)] sm:px-6 sm:text-sm">
              <strong className="text-[var(--text-primary)]">{t.after.overallNotesLabel}:</strong>{' '}
              {record.afterNotes}
            </div>
          )}
        </Card>

        {/* Visual Damage Mapper (if pins exist or read-only display) */}
        {(record.damage.bodyMapMarkers?.length ?? 0) > 0 && (
          <div className="mb-6">
            <DamageMapper markers={record.damage.bodyMapMarkers ?? []} readOnly />
          </div>
        )}

        {/* Replacement Parts Log */}
        <div className="mb-6">
          <ReplacementPartsPanel
            parts={record.replacementParts ?? []}
            defaultInstaller={record.repair.technicianName || record.repair.shopName || 'Repair Shop'}
            readOnly={record.lifecycleStage === 'closed'}
            onSaveParts={async (nextParts, summary) => {
              let next: RepairRecord = { ...record, replacementParts: nextParts }
              if (summary) {
                next = appendStatusEvent(
                  next,
                  record.lifecycleStage,
                  summary,
                  'shop',
                  record.repair.technicianName || record.repair.shopName || 'Repair Shop',
                )
              }
              const saved = await saveRecord(next)
              setRecord(saved)
              showToast(
                lang === 'hi' ? 'पार्ट विवरण सहेजा गया' : 'Replacement parts updated',
                'success',
              )
            }}
          />
        </div>

        {/* Warranty Details */}
        <div className="mb-6">
          <WarrantyPanel
            warranty={record.warranty}
            defaultProvider={record.repair.shopName || 'Repair Shop'}
            onSaveWarranty={async (nextWarranty) => {
              const next = appendStatusEvent(
                { ...record, warranty: nextWarranty },
                record.lifecycleStage,
                nextWarranty.enabled
                  ? `Warranty recorded: ${nextWarranty.durationDays} days by ${nextWarranty.providerName}`
                  : 'Warranty coverage disabled',
                'shop',
                nextWarranty.providerName || record.repair.shopName || 'Repair Shop',
              )
              const saved = await saveRecord(next)
              setRecord(saved)
              showToast(
                lang === 'hi' ? 'वारंटी विवरण सहेजा गया' : 'Warranty details updated',
                'success',
              )
            }}
          />
        </div>

        {/* Separated Before & After Evidence Management */}
        <Card className="mb-6 space-y-5">
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            {lang === 'hi'
              ? 'साक्ष्य प्रबंधन (पहले और बाद अलग)'
              : 'Evidence Management (Before & After)'}
          </h2>
          <EvidenceManager
            recordId={record.id}
            phase="before"
            uploadedBy="customer"
            items={attachments}
            readOnly={locked}
            onChange={setAttachments}
          />
          <div className="border-t border-[var(--border)] pt-4">
            <EvidenceManager
              recordId={record.id}
              phase="after"
              uploadedBy="customer"
              items={attachments}
              onChange={setAttachments}
            />
          </div>
        </Card>

        {/* Dual Signatures */}
        <Card className="mb-6 space-y-4">
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            {t.detail.signaturesTitle}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { title: t.sign.ownerSection, sig: record.signatures.owner },
              { title: t.sign.shopSection, sig: record.signatures.shop },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)] p-4"
              >
                <p className="text-xs font-bold text-[var(--text-secondary)] uppercase">
                  {item.title}
                </p>
                {item.sig ? (
                  <>
                    <div className="mt-2 rounded-xl border border-[var(--border)] bg-white p-2">
                      <img
                        src={item.sig.dataUrl}
                        alt={item.title}
                        className="h-24 w-full object-contain"
                      />
                    </div>
                    <p className="mt-2 text-sm font-bold text-[var(--text-primary)]">
                      {item.sig.name}
                    </p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {t.sign.timestampLabel}: {formatDateTime(item.sig.signedAt, lang)}
                    </p>
                  </>
                ) : (
                  <p className="py-8 text-center text-xs text-[var(--text-muted)]">
                    {t.sign.unsignedStatus}
                  </p>
                )}
              </div>
            ))}
          </div>

          {(record.afterSignatures?.owner || record.afterSignatures?.shop) && (
            <div className="border-t border-[var(--border)] pt-4">
              <p className="mb-3 text-xs font-bold tracking-wider text-[var(--primary-ink)] uppercase">
                {lang === 'hi'
                  ? 'रिपेयर के बाद पिकअप पुष्टि हस्ताक्षर'
                  : 'Post-Repair Pickup Acknowledgements'}
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  {
                    title: lang === 'hi' ? 'ग्राहक पिकअप हस्ताक्षर' : 'Customer Pickup Signature',
                    sig: record.afterSignatures?.owner ?? null,
                  },
                  {
                    title: lang === 'hi' ? 'शॉप हैंडओवर हस्ताक्षर' : 'Shop Handover Signature',
                    sig: record.afterSignatures?.shop ?? null,
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)] p-4"
                  >
                    <p className="text-xs font-bold text-[var(--text-secondary)] uppercase">
                      {item.title}
                    </p>
                    {item.sig ? (
                      <>
                        <div className="mt-2 rounded-xl border border-[var(--border)] bg-white p-2">
                          <img
                            src={item.sig.dataUrl}
                            alt={item.title}
                            className="h-24 w-full object-contain"
                          />
                        </div>
                        <p className="mt-2 text-sm font-bold text-[var(--text-primary)]">
                          {item.sig.name}
                        </p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {t.sign.timestampLabel}: {formatDateTime(item.sig.signedAt, lang)}
                        </p>
                      </>
                    ) : (
                      <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                        {t.sign.unsignedStatus}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        {/* Post-Repair Customer Feedback */}
        <div className="mb-6">
          <CustomerFeedbackPanel
            lifecycleStage={record.lifecycleStage}
            feedback={record.feedback}
            onSubmitFeedback={async (nextFeedback) => {
              const next = appendStatusEvent(
                { ...record, feedback: nextFeedback },
                record.lifecycleStage,
                `Customer submitted feedback (${nextFeedback.rating}/5)`,
                'customer',
                record.device.ownerName || 'Customer',
              )
              const saved = await saveRecord(next)
              setRecord(saved)
              showToast(
                lang === 'hi' ? 'ग्राहक प्रतिक्रिया सहेजी गई' : 'Feedback submitted — thank you!',
                'success',
              )
            }}
          />
        </div>

        {/* Immutable Version History */}
        <div className="mb-6">
          <VersionHistoryPanel record={record} onCreateNewVersion={handleCreateNewVersion} />
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs leading-relaxed text-[var(--text-secondary)]">
          {t.common.neutralNotice}
        </div>
      </div>

      <ShareInviteModal
        open={inviteOpen}
        record={record}
        onClose={() => setInviteOpen(false)}
        onUpdateRecord={handlePatchRecord}
      />

      <Modal
        open={deleteOpen}
        title={t.records.deleteModalTitle}
        description={t.records.deleteModalBody}
        onClose={() => setDeleteOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button variant="danger" onClick={() => void handleDelete()}>
              {t.common.delete}
            </Button>
          </>
        }
      >
        <p className="font-mono text-sm font-bold text-[var(--text-primary)]">
          {record.recordCode}
        </p>
      </Modal>
    </>
  )
}
