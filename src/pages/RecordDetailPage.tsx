import {
  ArrowLeft,
  Download,
  FileEdit,
  FileText,
  GitCompareArrows,
  Info,
  PenTool,
  Printer,
  Share2,
  Trash2,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  CheckStatusBadge,
  ComparisonStatusBadge,
  RecordStatusBadge,
} from '../components/records/StatusBadge'
import { PrintReportView } from '../components/repair/PrintReportView'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { Modal } from '../components/ui/Modal'
import { HARDWARE_TESTS } from '../constants/hardwareTests'
import { useToast } from '../hooks/useToast'
import { useLanguage } from '../i18n/LanguageContext'
import { downloadBackupJson } from '../lib/backup'
import { buildComparisonSummary } from '../lib/comparison'
import { deleteRecordAndAttachments, getAttachmentsByRecord, getRecordById } from '../lib/db'
import { formatDateTime, formatINR, maskImei } from '../lib/format'
import { blobToDataUrl } from '../lib/imageUtils'
import { downloadRepairPdf, shareRepairPdf } from '../lib/pdfGenerator'
import type { DamageAttachment, RepairRecord } from '../types/repair'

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
  const [deleteOpen, setDeleteOpen] = useState(false)

  useEffect(() => {
    if (!id) return
    let mounted = true
    void Promise.all([getRecordById(id), getAttachmentsByRecord(id)])
      .then(async ([rec, atts]) => {
        if (!mounted) return
        setRecord(rec ?? null)
        setAttachments(atts)
        const pairs = await Promise.all(
          atts.map(async (att) => [att.id, await blobToDataUrl(att.blob)] as const),
        )
        if (mounted) {
          setPhotoPreviews(Object.fromEntries(pairs))
        }
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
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

  const handleDownloadPdf = async () => {
    if (!record) return
    setPdfBusy(true)
    try {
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
      const result = await shareRepairPdf(record, attachments)
      if (result.status === 'shared') {
        showToast(t.detail.pdfSharedToast, 'success')
      } else if (result.status === 'cancelled') {
        showToast(t.detail.pdfShareCancelled, 'info')
      } else if (result.status === 'unsupported') {
        showToast(t.detail.pdfShareUnsupported, 'warning')
      } else {
        showToast(t.detail.pdfShareError, 'error')
      }
    } finally {
      setShareBusy(false)
    }
  }

  const handlePrint = () => {
    window.print()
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
        <Card className="py-12 text-center text-sm text-slate-500">{t.common.loading}</Card>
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
      {/* Native bilingual print view */}
      <PrintReportView record={record} photoPreviews={photoPreviews} />

      {/* Interactive screen view */}
      <div className="no-print mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
        <Link
          to="/records"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition hover:text-[#101B32]"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.detail.backToRecords}
        </Link>

        {/* Top Header Card */}
        <Card className="mb-6 space-y-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-sm font-extrabold text-[#101B32]">
                  {record.recordCode}
                </span>
                <RecordStatusBadge status={record.status} />
                {record.isDemo && <Badge tone="cyan">{t.common.demoBadge}</Badge>}
              </div>
              <h1 className="text-2xl font-extrabold text-[#101B32] sm:text-3xl">
                {[record.device.brand, record.device.model].filter(Boolean).join(' ') ||
                  t.detail.title}
              </h1>
              <p className="text-sm text-slate-600">
                {record.repair.shopName || t.common.notRecorded}
                {record.device.ownerName ? ` · ${record.device.ownerName}` : ''}
              </p>
            </div>

            {/* Workflow + PDF Action Bar */}
            <div className="flex flex-wrap items-center gap-2">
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
                onClick={handlePrint}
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

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              {record.status === 'draft' && (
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
                    variant="navy"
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
              className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
              icon={<Trash2 className="h-4 w-4" />}
              onClick={() => setDeleteOpen(true)}
            >
              {t.detail.deleteRecord}
            </Button>
          </div>

          <p className="text-[11px] text-slate-500">{t.detail.printHint}</p>
        </Card>

        {record.isDemo && (
          <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs font-medium text-sky-900 sm:text-sm">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
            <span>{t.common.demoRecordNotice}</span>
          </div>
        )}

        {/* Timestamps + Device Info */}
        <div className="mb-6 grid gap-5 lg:grid-cols-12">
          <Card className="space-y-3 lg:col-span-7">
            <h2 className="text-base font-bold text-[#101B32]">{t.wizard.review.deviceSummary}</h2>
            <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-slate-500">{t.wizard.device.brand}</dt>
                <dd className="font-semibold text-[#101B32]">{record.device.brand || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">{t.wizard.device.model}</dt>
                <dd className="font-semibold text-[#101B32]">{record.device.model || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">{t.wizard.device.androidVersion}</dt>
                <dd className="font-semibold text-[#101B32]">
                  {record.device.androidVersion || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">{t.wizard.device.ownerName}</dt>
                <dd className="font-semibold text-[#101B32]">{record.device.ownerName || '—'}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs text-slate-500">IMEI</dt>
                <dd className="font-semibold text-[#101B32]">
                  {record.device.imeiEnabled && record.device.imei
                    ? maskImei(record.device.imei)
                    : t.common.noneReported}
                </dd>
              </div>
            </dl>
          </Card>

          <Card className="space-y-3 lg:col-span-5">
            <h2 className="text-base font-bold text-[#101B32]">{t.detail.timestampsTitle}</h2>
            <dl className="space-y-2 text-xs sm:text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">{t.common.createdAt}</dt>
                <dd className="font-semibold text-[#101B32]">
                  {formatDateTime(record.createdAt, lang)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">{t.common.beforeSignedAt}</dt>
                <dd className="font-semibold text-[#101B32]">
                  {formatDateTime(record.beforeSignedAt, lang)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">{t.common.completedAt}</dt>
                <dd className="font-semibold text-[#101B32]">
                  {formatDateTime(record.completedAt, lang)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">{t.common.updatedAt}</dt>
                <dd className="font-semibold text-[#101B32]">
                  {formatDateTime(record.updatedAt, lang)}
                </dd>
              </div>
            </dl>
          </Card>
        </div>

        {/* Comparison Summary Cards when After Repair exists */}
        {hasAfter && (
          <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card className="border-emerald-200 bg-emerald-50/70 p-4">
              <p className="text-2xl font-extrabold text-emerald-800">{comparison.noChange}</p>
              <p className="text-xs font-bold text-emerald-900">{t.after.noChangeCount}</p>
            </Card>
            <Card className="border-blue-200 bg-blue-50/70 p-4">
              <p className="text-2xl font-extrabold text-blue-800">{comparison.changed}</p>
              <p className="text-xs font-bold text-blue-900">{t.after.changedCount}</p>
            </Card>
            <Card className="border-orange-200 bg-orange-50/70 p-4">
              <p className="text-2xl font-extrabold text-orange-800">
                {comparison.wasOkNowProblem}
              </p>
              <p className="text-xs font-bold text-orange-900">{t.after.wasOkNowProblemCount}</p>
            </Card>
            <Card className="border-slate-200 bg-slate-100 p-4">
              <p className="text-2xl font-extrabold text-slate-800">{comparison.unableToCheck}</p>
              <p className="text-xs font-bold text-slate-700">{t.after.unableCount}</p>
            </Card>
          </div>
        )}

        {/* Hardware Checklist & Optional Comparison Table */}
        <Card className="mb-6 overflow-hidden p-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4 sm:px-6">
            <h2 className="text-base font-bold text-[#101B32] sm:text-lg">
              {hasAfter ? t.detail.comparisonSectionTitle : t.detail.beforeSectionTitle}
            </h2>
            <Badge tone="cyan">{t.common.userReportedBadge}</Badge>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-[#F5F7FB] text-xs font-bold text-slate-600 uppercase">
                <tr>
                  <th className="px-5 py-3">{t.after.colCheck}</th>
                  <th className="px-4 py-3">{t.after.colBefore}</th>
                  {hasAfter && <th className="px-4 py-3">{t.after.colAfter}</th>}
                  {hasAfter && <th className="px-4 py-3">{t.after.colDiff}</th>}
                  <th className="px-4 py-3">{t.after.colNotes}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {HARDWARE_TESTS.map((test, idx) => {
                  const row = comparison.rows[idx]
                  return (
                    <tr key={test.id} className="align-top">
                      <td className="px-5 py-3">
                        <p className="font-bold text-[#101B32]">
                          {lang === 'hi' ? test.hi.label : test.en.label}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <CheckStatusBadge status={row.before.status} />
                        {row.before.measuredValue && (
                          <p className="mt-1 text-xs text-slate-600">{row.before.measuredValue}</p>
                        )}
                      </td>
                      {hasAfter && (
                        <td className="px-4 py-3">
                          <CheckStatusBadge status={row.after.status} />
                          {row.after.measuredValue && (
                            <p className="mt-1 text-xs text-slate-600">{row.after.measuredValue}</p>
                          )}
                        </td>
                      )}
                      {hasAfter && (
                        <td className="px-4 py-3">
                          <ComparisonStatusBadge result={row.result} />
                        </td>
                      )}
                      <td className="px-4 py-3 text-xs text-slate-600">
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
            <div className="border-t border-slate-100 bg-[#F5F7FB] px-5 py-3.5 text-xs text-slate-700 sm:px-6 sm:text-sm">
              <strong>{t.after.overallNotesLabel}:</strong> {record.afterNotes}
            </div>
          )}
        </Card>

        {/* Damage + Repair + Software Grid */}
        <div className="mb-6 grid gap-5 lg:grid-cols-2">
          <Card className="space-y-3">
            <h2 className="text-base font-bold text-[#101B32]">{t.detail.damageSectionTitle}</h2>
            <ul className="space-y-2 text-sm">
              {[
                { label: t.wizard.damage.screenCracks, item: record.damage.screenCracks },
                { label: t.wizard.damage.bodyScratches, item: record.damage.bodyScratches },
                { label: t.wizard.damage.cameraDamage, item: record.damage.cameraDamage },
                { label: t.wizard.damage.backPanelDamage, item: record.damage.backPanelDamage },
              ].map((d) => (
                <li
                  key={d.label}
                  className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-2 last:border-b-0"
                >
                  <div>
                    <p className="font-semibold text-[#101B32]">{d.label}</p>
                    {d.item.present && d.item.notes && (
                      <p className="text-xs text-slate-600">{d.item.notes}</p>
                    )}
                  </div>
                  {d.item.present ? (
                    <Badge tone="amber">
                      {t.common.present}
                      {d.item.severity ? ` · ${t.common[d.item.severity]}` : ''}
                    </Badge>
                  ) : (
                    <span className="text-xs font-medium text-emerald-700">{t.common.no}</span>
                  )}
                </li>
              ))}
              {record.damage.otherDefects.present && (
                <li className="border-t border-slate-100 pt-2">
                  <p className="font-semibold text-[#101B32]">{t.wizard.damage.otherDefects}</p>
                  <p className="text-xs text-slate-600">{record.damage.otherDefects.notes}</p>
                </li>
              )}
            </ul>
            {record.damage.additionalNotes && (
              <p className="rounded-xl bg-[#F5F7FB] p-3 text-xs text-slate-700">
                {record.damage.additionalNotes}
              </p>
            )}
          </Card>

          <Card className="space-y-3">
            <h2 className="text-base font-bold text-[#101B32]">{t.detail.repairSectionTitle}</h2>
            <dl className="space-y-2.5 text-sm">
              <div>
                <dt className="text-xs text-slate-500">{t.wizard.shop.shopName}</dt>
                <dd className="font-semibold text-[#101B32]">{record.repair.shopName || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">{t.wizard.shop.technicianName}</dt>
                <dd className="font-medium text-slate-700">
                  {record.repair.technicianName || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">{t.wizard.shop.reportedIssue}</dt>
                <dd className="font-medium text-slate-700">{record.repair.reportedIssue || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">{t.wizard.shop.proposedRepair}</dt>
                <dd className="font-medium text-slate-700">
                  {record.repair.proposedRepair || '—'}
                </dd>
              </div>
              <div className="flex flex-wrap gap-6">
                <div>
                  <dt className="text-xs text-slate-500">{t.wizard.shop.estimatedCost}</dt>
                  <dd className="font-extrabold text-[#101B32]">
                    {formatINR(record.repair.estimatedCost)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">{t.wizard.shop.customerApprovedWork}</dt>
                  <dd className="font-medium text-slate-700">
                    {record.repair.customerApprovedWork || '—'}
                  </dd>
                </div>
              </div>
            </dl>
          </Card>
        </div>

        {/* Software Snapshot */}
        <Card className="mb-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#101B32]">{t.detail.softwareSectionTitle}</h2>
            <Badge tone="slate">{t.common.userReportedBadge}</Badge>
          </div>
          <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <dt className="text-xs text-slate-500">{t.wizard.software.androidVersion}</dt>
              <dd className="font-semibold text-[#101B32]">
                {record.software.androidVersion || record.device.androidVersion || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{t.wizard.software.storageAvailable}</dt>
              <dd className="font-semibold text-[#101B32]">
                {record.software.storageAvailable || t.common.notRecorded}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{t.wizard.software.accessibilityServices}</dt>
              <dd className="font-semibold text-[#101B32]">
                {record.software.accessibilityServices || t.common.notRecorded}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{t.wizard.software.deviceAdministrators}</dt>
              <dd className="font-semibold text-[#101B32]">
                {record.software.deviceAdministrators || t.common.notRecorded}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{t.wizard.software.notificationAccess}</dt>
              <dd className="font-semibold text-[#101B32]">
                {record.software.notificationAccess || t.common.notRecorded}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">{t.wizard.software.installedAppsNote}</dt>
              <dd className="font-semibold text-[#101B32]">
                {record.software.installedAppsNote || t.common.notRecorded}
              </dd>
            </div>
          </dl>
        </Card>

        {/* Damage Photos Gallery */}
        {attachments.length > 0 && (
          <Card className="mb-6 space-y-3">
            <h2 className="text-base font-bold text-[#101B32]">
              {t.detail.photosTitle} ({attachments.length})
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
                >
                  {photoPreviews[att.id] && (
                    <img
                      src={photoPreviews[att.id]}
                      alt={att.fileName}
                      className="aspect-[4/3] w-full object-cover"
                    />
                  )}
                  <p className="truncate px-2.5 py-1.5 text-[11px] font-medium text-slate-600">
                    {att.fileName}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Dual Signatures */}
        <Card className="mb-6 space-y-4">
          <h2 className="text-base font-bold text-[#101B32]">{t.detail.signaturesTitle}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { title: t.sign.ownerSection, sig: record.signatures.owner },
              { title: t.sign.shopSection, sig: record.signatures.shop },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-[#F5F7FB]/70 p-4"
              >
                <p className="text-xs font-bold text-slate-600 uppercase">{item.title}</p>
                {item.sig ? (
                  <>
                    <div className="mt-2 rounded-xl border border-slate-200 bg-white p-2">
                      <img
                        src={item.sig.dataUrl}
                        alt={item.title}
                        className="h-24 w-full object-contain"
                      />
                    </div>
                    <p className="mt-2 text-sm font-bold text-[#101B32]">{item.sig.name}</p>
                    <p className="text-xs text-slate-500">
                      {t.sign.timestampLabel}: {formatDateTime(item.sig.signedAt, lang)}
                    </p>
                  </>
                ) : (
                  <p className="py-8 text-center text-xs text-slate-400">{t.sign.unsignedStatus}</p>
                )}
              </div>
            ))}
          </div>
        </Card>

        {/* Neutral Notice */}
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs leading-relaxed text-slate-600">
          {t.common.neutralNotice}
        </div>
      </div>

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
        <p className="font-mono text-sm font-bold text-[#101B32]">{record.recordCode}</p>
      </Modal>
    </>
  )
}
