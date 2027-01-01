import {
  Activity,
  CheckCircle2,
  Clock,
  Cloud,
  CloudOff,
  Download,
  FilePlus2,
  FolderOpen,
  GitCompareArrows,
  HardDrive,
  Info,
  Search,
  Sparkles,
  Wrench,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { DashboardCharts } from '../components/dashboard/DashboardCharts'
import { RecordCard } from '../components/records/RecordCard'
import { getStageLabel } from '../components/repair/RepairTimeline'
import { Badge } from '../components/ui/Badge'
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
import { formatDateTime } from '../lib/format'
import { isActiveRepair, isCompletedRepair, isPendingConfirmation } from '../lib/lifecycle'
import { downloadRepairPdf } from '../lib/pdfGenerator'
import { isSupabaseConfigured } from '../lib/supabase'
import type { RepairRecord } from '../types/repair'

type DashboardFilter = 'all' | 'active' | 'pending' | 'completed'

export function DashboardPage() {
  const { lang, t } = useLanguage()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const { records, loading, removeRecord, loadDemoSamples } = useRecords()

  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<DashboardFilter>('all')
  const [deleteTarget, setDeleteTarget] = useState<RepairRecord | null>(null)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

  const counts = useMemo(() => {
    const active = records.filter(isActiveRepair).length
    const completed = records.filter(isCompletedRepair).length
    const pending = records.filter(isPendingConfirmation).length
    return { total: records.length, active, completed, pending }
  }, [records])

  const eligibleForAfter = useMemo(
    () => records.find((r) => r.status === 'before_signed' && r.lifecycleStage !== 'closed'),
    [records],
  )

  const recentActivity = useMemo(() => {
    const events = records.flatMap((rec) =>
      (rec.statusHistory ?? []).map((h) => ({
        ...h,
        recordId: rec.id,
        recordCode: rec.recordCode,
        deviceName: [rec.device.brand, rec.device.model].filter(Boolean).join(' ') || rec.recordCode,
      })),
    )
    return events
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 6)
  }, [records])

  const filteredRecords = useMemo(() => {
    const q = query.trim().toLowerCase()
    return records.filter((rec) => {
      if (filter === 'active' && !isActiveRepair(rec)) return false
      if (filter === 'completed' && !isCompletedRepair(rec)) return false
      if (filter === 'pending' && !isPendingConfirmation(rec)) return false
      if (!q) return true
      return (
        rec.recordCode.toLowerCase().includes(q) ||
        rec.device.brand.toLowerCase().includes(q) ||
        rec.device.model.toLowerCase().includes(q) ||
        rec.repair.shopName.toLowerCase().includes(q) ||
        rec.device.ownerName.toLowerCase().includes(q)
      )
    })
  }, [records, query, filter])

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
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge tone={isSupabaseConfigured ? 'emerald' : 'slate'}>
              {isSupabaseConfigured ? (
                <Cloud className="h-3.5 w-3.5" />
              ) : (
                <CloudOff className="h-3.5 w-3.5" />
              )}
              {isSupabaseConfigured
                ? lang === 'hi'
                  ? 'Supabase क्लाउड कनेक्टेड'
                  : 'Supabase Cloud Connected'
                : lang === 'hi'
                  ? 'Local-First Mode (IndexedDB)'
                  : 'Local-First Mode (IndexedDB)'}
            </Badge>
            {!isSupabaseConfigured && (
              <Link to="/auth" className="text-xs font-semibold text-[#2563EB] hover:underline">
                {lang === 'hi' ? 'Supabase सेटअप →' : 'Configure Supabase →'}
              </Link>
            )}
          </div>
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

      {/* 4 Dynamic KPI Cards */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            label: t.dashboard.totalLabel,
            value: counts.total,
            icon: FolderOpen,
            color: 'text-[#101B32] bg-slate-100',
            target: 'all' as DashboardFilter,
          },
          {
            label: lang === 'hi' ? 'सक्रिय रिपेयर' : 'Active Repairs',
            value: counts.active,
            icon: Wrench,
            color: 'text-[#2563EB] bg-blue-50',
            target: 'active' as DashboardFilter,
          },
          {
            label: lang === 'hi' ? 'लंबित पुष्टि' : 'Pending Confirmations',
            value: counts.pending,
            icon: Clock,
            color: 'text-amber-700 bg-amber-50',
            target: 'pending' as DashboardFilter,
          },
          {
            label: t.dashboard.completedLabel,
            value: counts.completed,
            icon: CheckCircle2,
            color: 'text-emerald-700 bg-emerald-50',
            target: 'completed' as DashboardFilter,
          },
        ].map((stat) => {
          const Icon = stat.icon
          const selected = filter === stat.target
          return (
            <button
              key={stat.label}
              type="button"
              onClick={() => setFilter(stat.target)}
              className="cursor-pointer text-left"
            >
              <Card
                className={cn(
                  'h-full p-4 transition sm:p-5',
                  selected && 'ring-2 ring-[#2563EB]/40',
                )}
                interactive
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${stat.color}`}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <span className="text-2xl font-extrabold text-[#101B32] sm:text-3xl">
                    {loading ? '—' : stat.value}
                  </span>
                </div>
                <p className="mt-3 text-xs font-semibold text-slate-600 sm:text-sm">{stat.label}</p>
              </Card>
            </button>
          )
        })}
      </div>

      {/* Dynamic Charts derived strictly from actual records */}
      {!loading && records.length > 0 && (
        <div className="mt-6">
          <DashboardCharts records={records} />
        </div>
      )}

      {/* Records + Recent Activity Split */}
      <div className="mt-8 grid gap-6 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-[#101B32] sm:text-xl">
                {lang === 'hi' ? 'आपके रिपेयर रिकॉर्ड' : 'Repair Records'}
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
                <div className="relative flex-1">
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
                  {(
                    [
                      ['all', t.common.all],
                      ['active', lang === 'hi' ? 'सक्रिय' : 'Active'],
                      ['pending', lang === 'hi' ? 'लंबित' : 'Pending'],
                      ['completed', lang === 'hi' ? 'पूर्ण' : 'Completed'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setFilter(key)}
                      className={cn(
                        'cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition',
                        filter === key
                          ? 'bg-[#101B32] text-white dark:bg-[#2563EB]'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80',
                      )}
                    >
                      {label}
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
            <div className="grid gap-4 md:grid-cols-2">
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

        {/* Live Recent Activity Feed */}
        <div className="space-y-4 xl:col-span-4">
          <div className="flex items-center gap-2">
            <Activity className="h-4.5 w-4.5 text-[#2563EB]" />
            <h2 className="text-lg font-bold text-[#101B32]">{t.dashboard.recentTitle}</h2>
          </div>

          <Card className="space-y-4">
            {recentActivity.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                {lang === 'hi' ? 'अभी कोई गतिविधि नहीं है।' : 'No recent status updates yet.'}
              </p>
            ) : (
              <ul className="space-y-3.5">
                {recentActivity.map((ev) => (
                  <li
                    key={ev.id}
                    className="border-b border-slate-100 pb-3 last:border-b-0 last:pb-0"
                  >
                    <Link to={`/repair/${ev.recordId}`} className="group block">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#2563EB] group-hover:underline">
                          {ev.recordCode}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {formatDateTime(ev.createdAt, lang)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs font-bold text-[#101B32]">
                        {getStageLabel(ev.stage, lang)} · {ev.deviceName}
                      </p>
                      {ev.note && (
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-600">{ev.note}</p>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#101B32]">
                <HardDrive className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#101B32]">{t.dashboard.storageTitle}</h3>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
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
              className="w-full"
            >
              {t.dashboard.exportBackupBtn}
            </Button>
          </Card>
        </div>
      </div>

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
