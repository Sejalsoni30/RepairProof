import {
  AlertTriangle,
  Download,
  FilePlus2,
  FolderOpen,
  Search,
  Sparkles,
  Upload,
} from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { RecordCard } from '../components/records/RecordCard'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { Modal } from '../components/ui/Modal'
import { useRecords } from '../hooks/useRecords'
import { useToast } from '../hooks/useToast'
import { useLanguage } from '../i18n/LanguageContext'
import { downloadBackupJson, importBackupFromFile } from '../lib/backup'
import { cn } from '../lib/cn'
import { getAttachmentsByRecord } from '../lib/db'
import type { RecordStatus, RepairRecord } from '../types/repair'

export function RecordsPage() {
  const { t } = useLanguage()
  const { showToast } = useToast()
  const { records, loading, refresh, removeRecord, loadDemoSamples } = useRecords()

  const importInputRef = useRef<HTMLInputElement | null>(null)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | RecordStatus>('all')
  const [sortBy, setSortBy] = useState<'updated_desc' | 'created_desc' | 'created_asc' | 'cost_desc' | 'code_asc'>('updated_desc')
  const [deleteTarget, setDeleteTarget] = useState<RepairRecord | null>(null)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)
  const [importing, setImporting] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = records.filter((rec) => {
      if (statusFilter !== 'all' && rec.status !== statusFilter) return false
      if (!q) return true
      return (
        rec.recordCode.toLowerCase().includes(q) ||
        rec.device.brand.toLowerCase().includes(q) ||
        rec.device.model.toLowerCase().includes(q) ||
        rec.repair.shopName.toLowerCase().includes(q)
      )
    })
    return [...list].sort((a, b) => {
      if (sortBy === 'created_desc') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      if (sortBy === 'created_asc') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      if (sortBy === 'cost_desc') {
        return (Number.parseFloat(b.repair.estimatedCost) || 0) - (Number.parseFloat(a.repair.estimatedCost) || 0)
      }
      if (sortBy === 'code_asc') return a.recordCode.localeCompare(b.recordCode)
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    })
  }, [records, query, statusFilter, sortBy])

  const handleDownloadPdf = async (rec: RepairRecord) => {
    setDownloadingId(rec.id)
    try {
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

  const handleExportAll = async () => {
    setExporting(true)
    try {
      const { fileName, recordCount } = await downloadBackupJson()
      showToast(`${t.records.exportSuccessToast} (${recordCount}): ${fileName}`, 'success')
    } catch {
      showToast(t.detail.pdfErrorToast, 'error')
    } finally {
      setExporting(false)
    }
  }

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImporting(true)
    try {
      const res = await importBackupFromFile(file)
      await refresh()
      showToast(
        `${t.records.importSuccessToast} (${res.importedRecords} records, ${res.importedAttachments} photos)`,
        'success',
      )
    } catch (err) {
      const code = err instanceof Error ? err.message : ''
      if (code === 'INVALID_JSON') showToast(t.records.importErrorInvalidJson, 'error')
      else if (code === 'BACKUP_TOO_LARGE') showToast(t.records.importErrorSize, 'error')
      else showToast(t.records.importErrorSchema, 'error')
    } finally {
      setImporting(false)
      if (importInputRef.current) importInputRef.current.value = ''
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    await removeRecord(deleteTarget.id)
    setDeleteTarget(null)
    showToast(t.records.deletedToast, 'success')
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            {t.records.title}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[var(--text-secondary)] sm:text-base">
            {t.records.subtitle}
          </p>
        </div>

        <Link to="/repair/new">
          <Button variant="primary" icon={<FilePlus2 className="h-4 w-4" />}>
            {t.nav.newRepair}
          </Button>
        </Link>
      </div>

      {/* Browser storage loss notice + backup controls */}
      <Card className="mt-6 border-[var(--warning-border)] bg-[var(--warning-bg)]">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--warning)]" />
            <div>
              <h2 className="text-sm font-bold text-[var(--warning)]">
                {t.records.storageWarningTitle}
              </h2>
              <p className="mt-0.5 max-w-2xl text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                {t.records.storageWarningBody}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              loading={exporting}
              disabled={records.length === 0}
              icon={<Download className="h-4 w-4" />}
              onClick={() => void handleExportAll()}
            >
              {t.records.exportAllBtn}
            </Button>
            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
            <Button
              size="sm"
              variant="navy"
              loading={importing}
              icon={<Upload className="h-4 w-4" />}
              onClick={() => importInputRef.current?.click()}
            >
              {t.records.importBtn}
            </Button>
          </div>
        </div>
      </Card>

      {/* Search, Sort & Filter */}
      <Card className="mt-6 p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 md:max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.records.searchPlaceholder}
              className="min-h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-input)] py-2 pr-3 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Sort records"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="min-h-9 cursor-pointer rounded-lg border border-[var(--border)] bg-[var(--surface-input)] px-3 text-xs font-semibold text-[var(--text-primary)]"
            >
              <option value="updated_desc">Sort: Recently updated</option>
              <option value="created_desc">Sort: Newest created</option>
              <option value="created_asc">Sort: Oldest first</option>
              <option value="cost_desc">Sort: Highest estimate</option>
              <option value="code_asc">Sort: Record ID</option>
            </select>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'draft', 'before_signed', 'completed'] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className={cn(
                    'cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition',
                    statusFilter === key
                      ? 'bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]'
                      : 'bg-[var(--surface-secondary)] text-[var(--text-secondary)] hover:bg-[var(--primary-soft)] hover:text-[var(--primary-ink-hover)]',
                  )}
                >
                  {key === 'all' ? t.common.all : t.status[key]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <div className="mt-4 flex items-center justify-between text-xs font-semibold text-[var(--text-muted)]">
        <span>
          {filtered.length} {t.records.recordCountLabel}
        </span>
        <button
          type="button"
          onClick={async () => {
            await loadDemoSamples()
            showToast(t.common.saved, 'success')
          }}
          className="inline-flex cursor-pointer items-center gap-1 text-[var(--primary-ink)] hover:text-[var(--primary-ink-hover)] hover:underline"
        >
          <Sparkles className="h-3.5 w-3.5" />
          {t.records.loadDemoBtn}
        </button>
      </div>

      {/* Results Grid */}
      <div className="mt-4">
        {loading ? (
          <Card className="py-12 text-center text-sm text-[var(--text-muted)]">
            {t.common.loading}
          </Card>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<FolderOpen className="h-7 w-7" />}
            title={t.records.emptyTitle}
            description={t.records.emptyDesc}
            action={
              <>
                <Link to="/repair/new">
                  <Button variant="primary" icon={<FilePlus2 className="h-4 w-4" />}>
                    {t.nav.newRepair}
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
                  {t.records.loadDemoBtn}
                </Button>
              </>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((rec) => (
              <RecordCard
                key={rec.id}
                record={rec}
                onDelete={setDeleteTarget}
                onDownloadPdf={handleDownloadPdf}
                downloadingId={downloadingId}
              />
            ))}
          </div>
        )}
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
            <Button variant="danger" onClick={() => void confirmDelete()}>
              {t.common.delete}
            </Button>
          </>
        }
      >
        {deleteTarget && (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3 text-sm">
            <p className="font-mono font-bold text-[var(--text-primary)]">
              {deleteTarget.recordCode}
            </p>
            <p className="text-[var(--text-secondary)]">
              {deleteTarget.device.brand} {deleteTarget.device.model}
            </p>
          </div>
        )}
      </Modal>
    </div>
  )
}
