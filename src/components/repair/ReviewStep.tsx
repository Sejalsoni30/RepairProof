import { AlertTriangle, ArrowLeft, CheckCircle2, Edit3, PenTool } from 'lucide-react'
import { HARDWARE_TESTS } from '../../constants/hardwareTests'
import { useLanguage } from '../../i18n/LanguageContext'
import { countChecklistProgress } from '../../lib/comparison'
import { formatINR, maskImei } from '../../lib/format'
import type { DamageAttachment, RepairRecord } from '../../types/repair'
import { CheckStatusBadge } from '../records/StatusBadge'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'

interface ReviewStepProps {
  record: RepairRecord
  attachments: DamageAttachment[]
  onEditStep: (step: number) => void
  onBack: () => void
  onProceedToSign: () => void
}

function SectionHeader({
  title,
  step,
  editLabel,
  onEditStep,
}: {
  title: string
  step: number
  editLabel: string
  onEditStep: (step: number) => void
}) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
      <h3 className="text-sm font-bold text-[var(--text-primary)] sm:text-base">{title}</h3>
      <button
        type="button"
        onClick={() => onEditStep(step)}
        className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-[var(--primary)] transition hover:bg-[var(--primary-soft)]"
      >
        <Edit3 className="h-3.5 w-3.5" />
        {editLabel}
      </button>
    </div>
  )
}

export function ReviewStep({
  record,
  attachments,
  onEditStep,
  onBack,
  onProceedToSign,
}: ReviewStepProps) {
  const { lang, t } = useLanguage()
  const progress = countChecklistProgress(record.beforeHardware)
  const incomplete = progress.completed < progress.total

  const damageList = [
    { label: t.wizard.damage.screenCracks, item: record.damage.screenCracks },
    { label: t.wizard.damage.bodyScratches, item: record.damage.bodyScratches },
    { label: t.wizard.damage.cameraDamage, item: record.damage.cameraDamage },
    { label: t.wizard.damage.backPanelDamage, item: record.damage.backPanelDamage },
  ]

  return (
    <div className="space-y-5">
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)] sm:text-xl">
              {t.wizard.review.title}
            </h2>
            <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
              {t.wizard.review.subtitle}
            </p>
          </div>
          <Badge tone="navy">{record.recordCode}</Badge>
        </div>

        {incomplete && (
          <div className="flex items-start gap-2.5 rounded-xl border border-[var(--warning-border)] bg-[var(--warning-bg)] px-3.5 py-2.5 text-xs text-[var(--warning)]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {t.wizard.review.incompleteChecksWarning} ({progress.completed}/{progress.total})
            </span>
          </div>
        )}
      </Card>

      {/* Device Summary */}
      <Card className="space-y-3">
        <SectionHeader
          title={t.wizard.review.deviceSummary}
          step={1}
          editLabel={t.wizard.review.editSection}
          onEditStep={onEditStep}
        />
        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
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
            <dt className="text-xs text-[var(--text-muted)]">{t.wizard.device.androidVersion}</dt>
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
          <div>
            <dt className="text-xs text-[var(--text-muted)]">IMEI</dt>
            <dd className="font-semibold text-[var(--text-primary)]">
              {record.device.imeiEnabled && record.device.imei
                ? maskImei(record.device.imei)
                : t.common.noneReported}
            </dd>
          </div>
        </dl>
      </Card>

      {/* Hardware Summary */}
      <Card className="space-y-3">
        <SectionHeader
          title={t.wizard.review.hardwareSummary}
          step={2}
          editLabel={t.wizard.review.editSection}
          onEditStep={onEditStep}
        />
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {HARDWARE_TESTS.map((test) => {
            const entry = record.beforeHardware[test.id]
            return (
              <div
                key={test.id}
                className="flex flex-col justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-bold text-[var(--text-primary)]">
                    {lang === 'hi' ? test.hi.label : test.en.label}
                  </span>
                  <CheckStatusBadge status={entry.status} />
                </div>
                {(entry.measuredValue || entry.notes || entry.skipReason) && (
                  <p className="text-[11px] leading-snug text-[var(--text-secondary)]">
                    {entry.measuredValue && <strong>{entry.measuredValue} · </strong>}
                    {entry.status === 'skipped' ? entry.skipReason : entry.notes}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      </Card>

      {/* Software & Damage Row */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="space-y-3">
          <SectionHeader
            title={t.wizard.review.softwareSummary}
            step={3}
            editLabel={t.wizard.review.editSection}
            onEditStep={onEditStep}
          />
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-xs text-[var(--text-muted)]">
                {t.wizard.software.storageAvailable}
              </dt>
              <dd className="text-right font-medium text-[var(--text-primary)]">
                {record.software.storageAvailable || t.common.notRecorded}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-xs text-[var(--text-muted)]">
                {t.wizard.software.accessibilityServices}
              </dt>
              <dd className="text-right font-medium text-[var(--text-primary)]">
                {record.software.accessibilityServices || t.common.notRecorded}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-xs text-[var(--text-muted)]">
                {t.wizard.software.deviceAdministrators}
              </dt>
              <dd className="text-right font-medium text-[var(--text-primary)]">
                {record.software.deviceAdministrators || t.common.notRecorded}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-xs text-[var(--text-muted)]">
                {t.wizard.software.notificationAccess}
              </dt>
              <dd className="text-right font-medium text-[var(--text-primary)]">
                {record.software.notificationAccess || t.common.notRecorded}
              </dd>
            </div>
          </dl>
        </Card>

        <Card className="space-y-3">
          <SectionHeader
            title={t.wizard.review.damageSummary}
            step={4}
            editLabel={t.wizard.review.editSection}
            onEditStep={onEditStep}
          />
          <ul className="space-y-1.5 text-sm">
            {damageList.map((d) => (
              <li key={d.label} className="flex items-center justify-between gap-2">
                <span className="text-xs text-[var(--text-secondary)]">{d.label}</span>
                {d.item.present ? (
                  <Badge tone="amber">
                    {t.common.present}
                    {d.item.severity ? ` · ${t.common[d.item.severity]}` : ''}
                  </Badge>
                ) : (
                  <span className="text-xs font-medium text-[var(--success)]">{t.common.no}</span>
                )}
              </li>
            ))}
            <li className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-2">
              <span className="text-xs text-[var(--text-secondary)]">
                {t.wizard.review.photosAttached}
              </span>
              <Badge tone="blue">{attachments.length}</Badge>
            </li>
            {(record.damage.bodyMapMarkers?.length ?? 0) > 0 && (
              <li className="flex items-center justify-between gap-2">
                <span className="text-xs text-[var(--text-secondary)]">
                  {lang === 'hi' ? 'मैप किए गए डैमेज पिन' : 'Mapped Damage Pins'}
                </span>
                <Badge tone="amber">{record.damage.bodyMapMarkers?.length ?? 0}</Badge>
              </li>
            )}
          </ul>
        </Card>
      </div>

      {/* Repair Details Summary */}
      <Card className="space-y-3">
        <SectionHeader
          title={t.wizard.review.repairSummary}
          step={5}
          editLabel={t.wizard.review.editSection}
          onEditStep={onEditStep}
        />
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-[var(--text-muted)]">{t.wizard.shop.shopName}</dt>
            <dd className="font-semibold text-[var(--text-primary)]">
              {record.repair.shopName || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--text-muted)]">{t.wizard.shop.estimatedCost}</dt>
            <dd className="font-semibold tabular-nums text-[var(--text-primary)]">
              {record.repair.estimatedCost ? formatINR(record.repair.estimatedCost) : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--text-muted)]">{t.wizard.shop.reportedIssue}</dt>
            <dd className="font-medium text-[var(--text-secondary)]">
              {record.repair.reportedIssue || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--text-muted)]">{t.wizard.shop.proposedRepair}</dt>
            <dd className="font-medium text-[var(--text-secondary)]">
              {record.repair.proposedRepair || '—'}
            </dd>
          </div>
        </dl>
      </Card>

      {/* Neutrality Banner + Action */}
      <Card className="flex flex-col items-start justify-between gap-4 border-[var(--primary-soft-border)] bg-[var(--primary-soft)] sm:flex-row sm:items-center">
        <div className="flex items-start gap-2.5 text-xs leading-relaxed text-[var(--text-primary)] sm:text-sm">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--primary)]" />
          <span>{t.common.neutralNotice}</span>
        </div>
        <div className="flex w-full shrink-0 flex-wrap justify-end gap-2.5 sm:w-auto">
          <Button variant="secondary" icon={<ArrowLeft className="h-4 w-4" />} onClick={onBack}>
            {t.common.back}
          </Button>
          <Button
            size="lg"
            variant="primary"
            icon={<PenTool className="h-4 w-4" />}
            onClick={onProceedToSign}
          >
            {t.wizard.review.proceedToSign}
          </Button>
        </div>
      </Card>
    </div>
  )
}
