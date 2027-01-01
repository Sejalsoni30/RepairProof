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
  Smartphone,
  Sparkles,
  Wrench,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { DashboardCharts } from '../components/dashboard/DashboardCharts'
import { RecordCard } from '../components/records/RecordCard'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { Modal } from '../components/ui/Modal'
import { useAuth } from '../context/AuthContext'
import { useRecords } from '../hooks/useRecords'
import { useToast } from '../hooks/useToast'
import { useLanguage } from '../i18n/LanguageContext'
import { downloadBackupJson } from '../lib/backup'
import { cn } from '../lib/cn'
import {
  getAttachmentsByRecord,
  getDataBackendMode,
  isCloudConfigured,
} from '../lib/dataService'
import { formatDateTime } from '../lib/format'
import { getStageLabel, isActiveRepair, isCompletedRepair, isPendingConfirmation } from '../lib/lifecycle'
import type { RepairRecord } from '../types/repair'

type DashboardFilter = 'all' | 'active' | 'pending' | 'completed'

export function DashboardPage() {
  const { lang, t } = useLanguage()
  const { user } = useAuth()
  const { showToast } = useToast()
  const backendMode = getDataBackendMode()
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
      const [atts, { downloadRepairPdf }] = await Promise.all([
        getAttachmentsByRecord(rec.id),
        import('../lib/pdfGenerator'),
      ])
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
            <Badge tone={isCloudConfigured && user ? 'emerald' : isCloudConfigured ? 'cyan' : 'slate'}>
              {isCloudConfigured ? (
                <Cloud className="h-3.5 w-3.5" />
              ) : (
                <CloudOff className="h-3.5 w-3.5" />
              )}
              {backendMode === 'firebase'
                ? user
                  ? lang === 'hi'
                    ? 'Cloud Firestore कनेक्टेड'
                    : 'Cloud Firestore Connected'
                  : lang === 'hi'
                    ? 'Firestore तैयार (साइन-इन के लिए तैयार)'
                    : 'Firestore Configured (Sign in to sync)'
                : backendMode === 'supabase'
                  ? lang === 'hi'
                    ? 'Supabase क्लाउड कनेक्टेड'
                    : 'Supabase Cloud Connected'
                  : lang === 'hi'
                    ? 'Local-First Mode (IndexedDB)'
                    : 'Local-First Mode (IndexedDB)'}
            </Badge>
            {(!isCloudConfigured || !user) && (
              <Link to="/auth" className="text-xs font-semibold text-(--primary-ink) hover:text-(--primary-ink-hover) hover:underline">
                {backendMode === 'firebase'
                  ? lang === 'hi'
                    ? 'Firestore सिंक हेतु साइन इन करें →'
                    : 'Sign in for Cloud Sync →'
                  : lang === 'hi'
                    ? 'क्लाउड सेटअप →'
                    : 'Configure Cloud →'}
              </Link>
            )}
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-(--text-primary) sm:text-3xl">
            {t.dashboard.title}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-(--text-secondary) sm:text-base">
            {t.dashboard.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link to="/devices">
            <Button size="md" variant="secondary" icon={<Smartphone className="h-4 w-4" />}>
              {lang === 'hi' ? 'मेरे डिवाइस' : 'My Devices'}
            </Button>
          </Link>
          <Link to="/shop-dashboard">
            <Button size="md" variant="secondary">
              {lang === 'hi' ? 'शॉप डैशबोर्ड' : 'Shop Dashboard'}
            </Button>
          </Link>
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
      <div className="mt-6 flex items-start gap-3 rounded-2xl border border-(--primary-soft-border) bg-(--primary-soft) px-4 py-3.5 text-sm text-(--text-primary)">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-(--primary-ink)" />
        <div className="text-xs leading-relaxed sm:text-sm">
          <span className="font-bold">{t.dashboard.demoDisclaimerTitle}: </span>
          <span className="text-(--text-secondary)">{t.dashboard.demoDisclaimerBody}</span>
        </div>
      </div>

      {/* 4 Dynamic KPI Cards */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            label: t.dashboard.totalLabel,
            value: counts.total,
            icon: FolderOpen,
            iconStyle: 'bg-(--surface-secondary) text-(--text-primary)',
            target: 'all' as DashboardFilter,
          },
          {
            label: lang === 'hi' ? 'सक्रिय रिपेयर' : 'Active Repairs',
            value: counts.active,
            icon: Wrench,
            iconStyle: 'bg-(--primary-soft) text-(--primary-ink)',
            target: 'active' as DashboardFilter,
          },
          {
            label: lang === 'hi' ? 'लंबित पुष्टि' : 'Pending Confirmations',
            value: counts.pending,
            icon: Clock,
            iconStyle: 'bg-(--warning-bg) text-(--warning)',
            target: 'pending' as DashboardFilter,
          },
          {
            label: t.dashboard.completedLabel,
            value: counts.completed,
            icon: CheckCircle2,
            iconStyle: 'bg-(--success-bg) text-(--success)',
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
                  selected && 'border-(--primary) ring-2 ring-(--primary-soft)',
                )}
                interactive
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl ${stat.iconStyle}`}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <span className="text-2xl font-extrabold tabular-nums text-(--text-primary) sm:text-3xl">
                    {loading ? '—' : stat.value}
                  </span>
                </div>
                <p className="mt-3 text-xs font-semibold text-(--text-secondary) sm:text-sm">
                  {stat.label}
                </p>
              </Card>
            </button>
          )
        })}
      </div>

      {/* Dynamic Charts */}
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
              <h2 className="text-lg font-bold text-(--text-primary) sm:text-xl">
                {lang === 'hi' ? 'आपके रिपेयर रिकॉर्ड' : 'Repair Records'}
              </h2>
              <p className="text-xs text-(--text-muted) sm:text-sm">
                {t.dashboard.recentSubtitle}
              </p>
            </div>
            <Link to="/records" className="text-sm font-semibold text-(--primary-ink) hover:text-(--primary-ink-hover) hover:underline">
              {t.nav.records} →
            </Link>
          </div>

          {records.length > 0 && (
            <Card className="p-4">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-(--text-muted)" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t.dashboard.searchPlaceholder}
                    className="min-h-10 w-full rounded-xl border border-(--border) bg-(--surface-input) py-2 pr-3 pl-10 text-sm text-(--text-primary) placeholder:text-(--text-muted) focus:border-(--primary)"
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
                          ? 'bg-(--primary) text-white hover:bg-(--primary-hover)'
                          : 'bg-(--surface-secondary) text-(--text-secondary) hover:bg-(--primary-soft) hover:text-(--primary-ink-hover)',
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
            <Card className="py-12 text-center text-sm text-(--text-muted)">
              {t.common.loading}
            </Card>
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
            <Card className="py-10 text-center text-sm text-(--text-secondary)">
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
            <Activity className="h-4.5 w-4.5 text-(--primary-ink)" />
            <h2 className="text-lg font-bold text-(--text-primary)">
              {t.dashboard.recentTitle}
            </h2>
          </div>

          <Card className="space-y-4">
            {recentActivity.length === 0 ? (
              <p className="py-6 text-center text-xs text-(--text-muted)">
                {lang === 'hi' ? 'अभी कोई गतिविधि नहीं है।' : 'No recent status updates yet.'}
              </p>
            ) : (
              <ul className="space-y-3.5">
                {recentActivity.map((ev) => (
                  <li
                    key={ev.id}
                    className="border-b border-(--border) pb-3 last:border-b-0 last:pb-0"
                  >
                    <Link to={`/repair/${ev.recordId}`} className="group block">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-bold text-(--primary-ink) group-hover:text-(--primary-ink-hover) group-hover:underline">
                          {ev.recordCode}
                        </span>
                        <span className="text-[10px] text-(--text-muted)">
                          {formatDateTime(ev.createdAt, lang)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs font-bold text-(--text-primary)">
                        {getStageLabel(ev.stage, lang)} · {ev.deviceName}
                      </p>
                      {ev.note && (
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-(--text-secondary)">
                          {ev.note}
                        </p>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-(--surface-secondary) text-(--text-primary)">
                <HardDrive className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-(--text-primary)">
                  {t.dashboard.storageTitle}
                </h3>
                <p className="mt-0.5 text-xs leading-relaxed text-(--text-secondary)">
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
          <div className="rounded-xl border border-(--border) bg-(--surface-secondary) p-3 text-sm">
            <p className="font-mono font-bold text-(--text-primary)">
              {deleteTarget.recordCode}
            </p>
            <p className="text-(--text-secondary)">
              {deleteTarget.device.brand} {deleteTarget.device.model}
            </p>
          </div>
        )}
      </Modal>
    </div>
  )
}
