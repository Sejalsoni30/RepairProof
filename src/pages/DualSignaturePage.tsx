import { ArrowLeft, CheckCircle2, FileText, GitCompareArrows, Info, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { SignaturePad } from '../components/repair/SignaturePad'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { TextField } from '../components/ui/Input'
import { useToast } from '../hooks/useToast'
import { useLanguage } from '../i18n/LanguageContext'
import { getAttachmentsByRecord, getRecordById, saveRecord } from '../lib/db'
import { formatDateTime } from '../lib/format'
import { appendStatusEvent } from '../lib/lifecycle'
import type { DamageAttachment, RepairRecord } from '../types/repair'

export function DualSignaturePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { lang, t } = useLanguage()
  const { showToast } = useToast()

  const [record, setRecord] = useState<RepairRecord | null>(null)
  const [attachments, setAttachments] = useState<DamageAttachment[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [pdfLoading, setPdfLoading] = useState(false)

  const [ownerName, setOwnerName] = useState('')
  const [ownerSig, setOwnerSig] = useState('')
  const [ownerConfirmed, setOwnerConfirmed] = useState(false)

  const [shopName, setShopName] = useState('')
  const [shopSig, setShopSig] = useState('')
  const [shopConfirmed, setShopConfirmed] = useState(false)

  const [validationError, setValidationError] = useState<string | null>(null)
  const [justSigned, setJustSigned] = useState(false)

  useEffect(() => {
    if (!id) return
    let mounted = true
    void Promise.all([getRecordById(id), getAttachmentsByRecord(id)])
      .then(([rec, atts]) => {
        if (!mounted) return
        if (rec) {
          setRecord(rec)
          setOwnerName(rec.signatures.owner?.name || rec.device.ownerName || '')
          setOwnerSig(rec.signatures.owner?.dataUrl || '')
          setOwnerConfirmed(Boolean(rec.signatures.owner?.confirmed))
          setShopName(
            rec.signatures.shop?.name || rec.repair.technicianName || rec.repair.shopName || '',
          )
          setShopSig(rec.signatures.shop?.dataUrl || '')
          setShopConfirmed(Boolean(rec.signatures.shop?.confirmed))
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

  const handleSave = async () => {
    if (!record) return
    setValidationError(null)

    if (!ownerName.trim() || !shopName.trim()) {
      setValidationError(t.sign.needBothNames)
      return
    }
    if (!ownerSig || !shopSig) {
      setValidationError(t.sign.needBothSignatures)
      return
    }
    if (!ownerConfirmed || !shopConfirmed) {
      setValidationError(t.sign.needBothConfirmations)
      return
    }

    setSaving(true)
    try {
      const now = new Date().toISOString()
      let updated: RepairRecord = {
        ...record,
        status: record.status === 'completed' ? 'completed' : 'before_signed',
        beforeSignedAt: now,
        lockedAt: now,
        signatures: {
          owner: {
            name: ownerName.trim(),
            dataUrl: ownerSig,
            confirmed: true,
            signedAt: now,
          },
          shop: {
            name: shopName.trim(),
            dataUrl: shopSig,
            confirmed: true,
            signedAt: now,
          },
        },
      }
      if (
        updated.lifecycleStage === 'repair_created' ||
        updated.lifecycleStage === 'before_completed'
      ) {
        updated = appendStatusEvent(
          updated,
          'before_completed',
          `Before-repair inspection acknowledged (v${updated.version})`,
          'customer',
          ownerName.trim(),
        )
        updated = appendStatusEvent(
          updated,
          'shop_confirmed',
          `Repair shop acknowledged handover condition (v${updated.version})`,
          'shop',
          shopName.trim(),
        )
      }
      const saved = await saveRecord(updated)
      setRecord(saved)
      setJustSigned(true)
      showToast(t.sign.signedSuccessToast, 'success')
    } finally {
      setSaving(false)
    }
  }

  const handleDownloadPdf = async () => {
    if (!record) return
    try {
      setPdfLoading(true)
      const { downloadRepairPdf } = await import('../lib/pdfGenerator')
      const { fileName } = await downloadRepairPdf(record, attachments)
      showToast(`${t.detail.pdfDownloadedToast}: ${fileName}`, 'success')
    } catch {
      showToast(t.detail.pdfErrorToast, 'error')
    } finally {
      setPdfLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <Card className="py-12 text-center text-sm text-[var(--text-muted)]">
          {t.common.loading}
        </Card>
      </div>
    )
  }

  if (!record) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={<ShieldCheck className="h-6 w-6" />}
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

  return (
    <div className="mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {t.sign.title}
            </h1>
            <Badge tone="navy">{record.recordCode}</Badge>
          </div>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.sign.subtitle}</p>
        </div>

        <Link to={`/repair/${record.id}/before`}>
          <Button variant="secondary" size="sm" icon={<ArrowLeft className="h-4 w-4" />}>
            {t.sign.backToReview}
          </Button>
        </Link>
      </div>

      {/* Shared device note */}
      <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-[var(--primary-soft-border)] bg-[var(--primary-soft)] px-4 py-3 text-xs leading-relaxed text-[var(--text-primary)] sm:text-sm">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--primary-ink)]" />
        <span>{t.sign.sharedDeviceNote}</span>
      </div>

      {/* Success panel after saving */}
      {justSigned && (
        <Card className="mb-6 border-[var(--success-border)] bg-[var(--success-bg)]">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[var(--success)]" />
              <div>
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  {t.sign.signedSuccessToast}
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)] sm:text-sm">
                  {t.sign.timestampLabel}: {formatDateTime(record.beforeSignedAt, lang)}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                icon={<FileText className="h-4 w-4" />}
                loading={pdfLoading}
                onClick={() => void handleDownloadPdf()}
              >
                {t.sign.downloadNow}
              </Button>
              <Link to={`/repair/${record.id}`}>
                <Button size="sm" variant="navy">
                  {t.sign.viewRecordBtn}
                </Button>
              </Link>
              <Link to={`/repair/${record.id}/after`}>
                <Button size="sm" variant="primary" icon={<GitCompareArrows className="h-4 w-4" />}>
                  {t.sign.startAfterBtn}
                </Button>
              </Link>
            </div>
          </div>
        </Card>
      )}

      {/* Compact record summary */}
      <Card className="mb-6 flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
        <div className="text-sm">
          <span className="text-xs font-semibold text-[var(--text-muted)] uppercase">Device: </span>
          <span className="font-bold text-[var(--text-primary)]">
            {record.device.brand} {record.device.model}
          </span>
        </div>
        <div className="text-sm">
          <span className="text-xs font-semibold text-[var(--text-muted)] uppercase">Shop: </span>
          <span className="font-bold text-[var(--text-primary)]">
            {record.repair.shopName || '—'}
          </span>
        </div>
        <div className="text-sm">
          <span className="text-xs font-semibold text-[var(--text-muted)] uppercase">Issue: </span>
          <span className="font-medium text-[var(--text-secondary)]">
            {record.repair.reportedIssue || '—'}
          </span>
        </div>
      </Card>

      {/* Two signature cards */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex items-start justify-between gap-2 border-b border-[var(--border)] pb-3">
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)] sm:text-lg">
                {t.sign.ownerSection}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {t.sign.ownerSubtitle}
              </p>
            </div>
            <Badge tone={ownerSig ? 'emerald' : 'slate'}>
              {ownerSig ? t.sign.signedStatus : t.sign.unsignedStatus}
            </Badge>
          </div>

          <TextField
            label={t.sign.nameLabel}
            placeholder={t.sign.ownerNamePlaceholder}
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            required
          />

          <SignaturePad
            label={t.sign.ownerSection}
            strokeColor="#111827"
            value={ownerSig}
            onChange={setOwnerSig}
          />

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3">
            <input
              type="checkbox"
              checked={ownerConfirmed}
              onChange={(e) => setOwnerConfirmed(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[var(--primary)]"
            />
            <span className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {t.sign.confirmOwner}
            </span>
          </label>

          <p className="text-[11px] font-medium text-[var(--text-muted)]">
            {t.sign.timestampLabel}:{' '}
            {record.signatures.owner?.signedAt
              ? formatDateTime(record.signatures.owner.signedAt, lang)
              : t.sign.confirmTimestamp}
          </p>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-start justify-between gap-2 border-b border-[var(--border)] pb-3">
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)] sm:text-lg">
                {t.sign.shopSection}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                {t.sign.shopSubtitle}
              </p>
            </div>
            <Badge tone={shopSig ? 'emerald' : 'slate'}>
              {shopSig ? t.sign.signedStatus : t.sign.unsignedStatus}
            </Badge>
          </div>

          <TextField
            label={t.sign.nameLabel}
            placeholder={t.sign.shopNamePlaceholder}
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            required
          />

          <SignaturePad
            label={t.sign.shopSection}
            strokeColor="#059669"
            value={shopSig}
            onChange={setShopSig}
          />

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3">
            <input
              type="checkbox"
              checked={shopConfirmed}
              onChange={(e) => setShopConfirmed(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[var(--primary)]"
            />
            <span className="text-xs leading-relaxed text-[var(--text-secondary)]">
              {t.sign.confirmShop}
            </span>
          </label>

          <p className="text-[11px] font-medium text-[var(--text-muted)]">
            {t.sign.timestampLabel}:{' '}
            {record.signatures.shop?.signedAt
              ? formatDateTime(record.signatures.shop.signedAt, lang)
              : t.sign.confirmTimestamp}
          </p>
        </Card>
      </div>

      {validationError && (
        <div className="mt-5 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-4 py-3 text-sm font-medium text-[var(--danger)]">
          {validationError}
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <Link to={`/repair/${record.id}/before`}>
          <Button variant="secondary" icon={<ArrowLeft className="h-4 w-4" />}>
            {t.sign.backToReview}
          </Button>
        </Link>
        <Button
          size="lg"
          variant="primary"
          loading={saving}
          icon={<CheckCircle2 className="h-4.5 w-4.5" />}
          onClick={() => void handleSave()}
        >
          {t.sign.saveAndComplete}
        </Button>
      </div>
    </div>
  )
}
