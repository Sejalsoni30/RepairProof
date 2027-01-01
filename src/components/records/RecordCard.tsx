import { ArrowRight, Calendar, FileEdit, FileText, GitCompareArrows, Smartphone, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../i18n/LanguageContext'
import { formatDateTime, formatINR } from '../../lib/format'
import { getStageLabel, getWarrantyStatus } from '../../lib/lifecycle'
import type { RepairRecord } from '../../types/repair'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { RecordStatusBadge } from './StatusBadge'

interface RecordCardProps {
  record: RepairRecord
  onDelete?: (record: RepairRecord) => void
  onDownloadPdf?: (record: RepairRecord) => void
  downloadingId?: string | null
}

export function RecordCard({ record, onDelete, onDownloadPdf, downloadingId }: RecordCardProps) {
  const { lang, t } = useLanguage()

  const deviceTitle =
    [record.device.brand, record.device.model].filter(Boolean).join(' ') ||
    (lang === 'hi' ? 'अधूरा डिवाइस विवरण' : 'Untitled device')

  return (
    <Card className="flex flex-col justify-between gap-4" interactive>
      <div className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
              {record.recordCode}
            </span>
            <RecordStatusBadge status={record.status} />
            <Badge tone="slate">v{record.version}</Badge>
            {getWarrantyStatus(record.warranty).state === 'active' && (
              <Badge tone="emerald">Warranty {record.warranty?.durationDays}d</Badge>
            )}
            {record.isDemo && <Badge tone="cyan">{t.common.demoBadge}</Badge>}
          </div>
          {record.repair.estimatedCost && (
            <span className="text-xs font-bold tabular-nums text-[var(--text-primary)]">
              {formatINR(record.repair.estimatedCost)}
            </span>
          )}
        </div>

        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] text-[var(--primary-ink)]">
            <Smartphone className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-base font-bold text-[var(--text-primary)]">
              {deviceTitle}
            </h3>
            <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
              {record.repair.shopName || record.device.ownerName || t.common.notRecorded}
            </p>
            {record.repair.reportedIssue && (
              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--text-muted)]">
                {record.repair.reportedIssue}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" />
            <span>
              {t.common.updatedAt}: {formatDateTime(record.updatedAt, lang)}
            </span>
          </span>
          <span className="font-semibold text-[var(--primary-ink)]">
            {getStageLabel(record.lifecycleStage, lang)}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3">
        <Link to={`/repair/${record.id}`} className="flex-1 sm:flex-initial">
          <Button
            size="sm"
            variant="secondary"
            iconRight={<ArrowRight className="h-3.5 w-3.5" />}
            className="w-full sm:w-auto"
          >
            {t.common.view}
          </Button>
        </Link>

        {record.status === 'draft' && (
          <Link to={`/repair/${record.id}/before`}>
            <Button size="sm" variant="outline" icon={<FileEdit className="h-3.5 w-3.5" />}>
              {t.common.continueDraft}
            </Button>
          </Link>
        )}

        {record.status === 'before_signed' && (
          <Link to={`/repair/${record.id}/after`}>
            <Button size="sm" variant="primary" icon={<GitCompareArrows className="h-3.5 w-3.5" />}>
              {t.common.startAfterRepair}
            </Button>
          </Link>
        )}

        {onDownloadPdf && (
          <Button
            size="sm"
            variant="ghost"
            icon={<FileText className="h-3.5 w-3.5" />}
            loading={downloadingId === record.id}
            onClick={() => onDownloadPdf(record)}
          >
            PDF
          </Button>
        )}

        {onDelete && (
          <button
            type="button"
            onClick={() => onDelete(record)}
            className="ml-auto inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] transition hover:bg-[var(--danger-bg)] hover:text-[var(--danger)]"
            aria-label={t.common.delete}
            title={t.common.delete}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </Card>
  )
}
