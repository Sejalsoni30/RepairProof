import {
  CheckCircle2,
  Clock,
  Download,
  FileEdit,
  FilePlus2,
  FolderOpen,
  GitCompareArrows,
  HardDrive,
  Info,
  Search,
  Sparkles,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { RecordCard } from '../components/records/RecordCard'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { Modal } from '../components/ui/Modal'
import { useRecords } from '../hooks/useRecords'
import { useToast } from '../hooks/useToast'
import { useLanguage } from '../i18n/LanguageContext'
import { downloadBackupJson } from '../lib/backup'
import { cn } from '../lib/cn'
import { getAttachmentsByRecord } from '../lib/db'
import { downloadRepairPdf } from '../lib/pdfGenerator'
import type { RecordStatus, RepairRecord } from '../types/repair'

export function DashboardPage() {
  const { t } = useLanguage()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const { records, loading, removeRecord, loadDemoSamples } = useRecords()

  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | RecordStatus>('all')
  const [deleteTarget, setDeleteTarget] = useState<RepairRecord | null>(null)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

  const counts = useMemo(() => {
    const draft = records.filter((r) => r.status === 'draft').length
    const beforeSigned = records.filter((r) => r.status === 'before_signed').length
    const completed = records.filter((r) => r.status === 'completed').length
    return { total: records.length, draft, beforeSigned, completed }
  }, [records])

  const eligibleForAfter = useMemo(
    () => records.find((r) => r.status === 'before_signed'),
    [records],
  )

  const filteredRecords = useMemo(() => {
    const q = query.trim().toLowerCase()
    return records.filter((rec) => {
      if (statusFilter !== 'all' && rec.status !== statusFilter) return false
      if (!q) return true
      return (
        rec.recordCode.toLowerCase().includes(q) ||
        rec.device.brand.toLowerCase().includes(q) ||
        rec.device.model.toLowerCase().includes(q) ||
        rec.repair.shopName.toLowerCase().includes(q) ||
        rec.device.ownerName.toLowerCase().includes(q)
      )
    })
  }, [records, query, statusFilter])

  const handleDownloadPdf = async (rec: RepairRecord) => {
    try {
      setDownloadingId(rec.id)
      const atts = await getAttachmentsByRecord(rec.id)
      const { fileName } = await downloadRepairPdf(rec, atts)
      showToast(`${t.detail.pdfDownloadedToast}: ${fileName}`, 'success')
    } catch {
      showToast(t.detail.pdfErrorToast, 'error')
    } finally {
      setDownloadingId(null)
    }
  }

  const handleExportBackup = async () => {
    try {
      const { fileName } = await downloadBackupJson()
      showToast(`${t.records.exportSuccessToast}: ${fileName}`, 'success')
    } catch {
      showToast(t.detail.pdfErrorToast, 'error')
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    await removeRecord(deleteTarget.id)
    setDeleteTarget(null)
    showToast(t.records.deletedToast, 'success')
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#101B32] sm:text-3xl">
            {t.dashboard.title}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            {t.dashboard.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link to="/repair/new">
            <Button size="md" variant="primary" icon={<FilePlus2 className="h-4 w-4" />}>
              {t.dashboard.startBeforeBtn}
            </Button>
          </Link>
          {eligibleForAfter && (
            <Button
              size="md"
              variant="navy"
              icon={<GitCompareArrows className="h-4 w-4" />}
              onClick={() => navigate(`/repair/${eligibleForAfter.id}/after`)}
            >
              {t.dashboard.startAfterBtn}
            </Button>
          )}
        </div>
      </div>

      {/* Honest Demo & Local Data Notice */}
      <div className="mt-6 flex items-start gap-3 rounded-2xl border border-blue-200/80 bg-blue-50/70 px-4 py-3.5 text-sm text-[#101B32]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
        <div className="text-xs leading-relaxed sm:text-sm">
          <span className="font-bold">{t.dashboard.demoDisclaimerTitle}: </span>
          <span className="text-slate-700">{t.dashboard.demoDisclaimerBody}</span>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: t.dashboard.totalLabel, value: counts.total, icon: FolderOpen, color: 'text-[#101B32] bg-slate-100' },
          { label: t.dashboard.draftLabel, value: counts.draft, icon: FileEdit, color: 'text-slate-700 bg-slate-100' },
          { label: t.dashboard.beforeSignedLabel, value: counts.beforeSigned, icon: Clock, color: 'text-[#2563EB] bg-blue-50' },
          { label: t.dashboard.completedLabel, value: counts.completed, icon: CheckCircle2, color: 'text-emerald-700 bg-emerald-50' },
        ].map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.label} className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${stat.color}`}>
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <span className="text-2xl font-extrabold text-[#101B32] sm:text-3xl">
                  {loading ? '—' : stat.value}
                </span>
              </div>
              <p className="mt-3 text-xs font-semibold text-slate-600 sm:text-sm">{stat.label}</p>
            </Card>
          )
        })}
      </div>

      {/* Recent Activity + Controls */}
      <div className="mt-8 space-y-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-[#101B32] sm:text-xl">
              {t.dashboard.recentTitle}
            </h2>
            <p className="text-xs text-slate-500 sm:text-sm">{t.dashboard.recentSubtitle}</p>
          </div>
          <Link to="/records" className="text-sm font-semibold text-[#2563EB] hover:underline">
            {t.nav.records} →
          </Link>
        </div>

        {records.length > 0 && (
          <Card className="p-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="relative flex-1 md:max-w-sm">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t.dashboard.searchPlaceholder}
                  className="min-h-10 w-full rounded-xl border border-slate-200 bg-[#F5F7FB]/60 py-2 pr-3 pl-10 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'draft', 'before_signed', 'completed'] as const).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setStatusFilter(key)}
                    className={cn(
                      'cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition',
                      statusFilter === key
                        ? 'bg-[#101B32] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80',
                    )}
                  >
                    {key === 'all' ? t.common.all : t.status[key]}
                  </button>
                ))}
              </div>
            </div>
          </Card>
        )}

        {loading ? (
          <Card className="py-12 text-center text-sm text-slate-500">{t.common.loading}</Card>
        ) : records.length === 0 ? (
          <EmptyState
            icon={<FolderOpen className="h-7 w-7" />}
            title={t.dashboard.emptyTitle}
            description={t.dashboard.emptyDesc}
            action={
              <>
                <Link to="/repair/new">
                  <Button variant="primary" icon={<FilePlus2 className="h-4 w-4" />}>
                    {t.dashboard.emptyBtn}
                  </Button>
                </Link>
                <Button
                  variant="secondary"
                  icon={<Sparkles className="h-4 w-4" />}
                  onClick={async () => {
                    await loadDemoSamples()
                    showToast(t.common.saved, 'success')
                  }}
                >
                  {t.dashboard.loadDemoBtn}
                </Button>
              </>
            }
          />
        ) : filteredRecords.length === 0 ? (
          <Card className="py-10 text-center text-sm text-slate-600">
            {t.dashboard.noFilterMatches}
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredRecords.map((rec) => (
              <RecordCard
                key={rec.id}
                record={rec}
                onDelete={(r) => setDeleteTarget(r)}
                onDownloadPdf={handleDownloadPdf}
                downloadingId={downloadingId}
              />
            ))}
          </div>
        )}
      </div>

      {/* Backup reminder strip */}
      <Card className="mt-8 flex flex-col items-start justify-between gap-4 border-slate-200 bg-white sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#101B32]">
            <HardDrive className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#101B32]">{t.dashboard.storageTitle}</h3>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
              {t.dashboard.storageDesc}
            </p>
          </div>
        </div>
        <Button
          size="sm"
          variant="secondary"
          icon={<Download className="h-4 w-4" />}
          onClick={handleExportBackup}
          disabled={records.length === 0}
        >
          {t.dashboard.exportBackupBtn}
        </Button>
      </Card>

      <Modal
        open={Boolean(deleteTarget)}
        title={t.records.deleteModalTitle}
        description={t.records.deleteModalBody}
        onClose={() => setDeleteTarget(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              {t.common.cancel}
            </Button>
            <Button variant="danger" onClick={handleConfirmDelete}>
              {t.common.delete}
            </Button>
          </>
        }
      >
        {deleteTarget && (
          <div className="rounded-xl border border-slate-200 bg-[#F5F7FB] p-3 text-sm">
            <p className="font-mono font-bold text-[#101B32]">{deleteTarget.recordCode}</p>
            <p className="text-slate-600">
              {deleteTarget.device.brand} {deleteTarget.device.model}
            </p>
          </div>
        )}
      </Modal>
    </div>
  )
}
