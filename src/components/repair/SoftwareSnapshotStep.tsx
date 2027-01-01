import { ArrowLeft, ArrowRight, Cpu, Info } from 'lucide-react'
import { useState } from 'react'
import { useLanguage } from '../../i18n/LanguageContext'
import type { SoftwareSnapshot } from '../../types/repair'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { TextAreaField, TextField } from '../ui/Input'

interface SoftwareSnapshotStepProps {
  initialValues: SoftwareSnapshot
  fallbackAndroidVersion: string
  onBack: () => void
  onSaveAndNext: (values: SoftwareSnapshot) => Promise<void>
}

export function SoftwareSnapshotStep({
  initialValues,
  fallbackAndroidVersion,
  onBack,
  onSaveAndNext,
}: SoftwareSnapshotStepProps) {
  const { t } = useLanguage()
  const [form, setForm] = useState<SoftwareSnapshot>({
    ...initialValues,
    androidVersion: initialValues.androidVersion || fallbackAndroidVersion,
  })

  const update = <K extends keyof SoftwareSnapshot>(key: K, value: SoftwareSnapshot[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <Card className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
            <Cpu className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#101B32] sm:text-xl">
              {t.wizard.software.title}
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">{t.wizard.software.subtitle}</p>
          </div>
        </div>
        <Badge tone="cyan">{t.common.userReportedBadge}</Badge>
      </div>

      {/* Explicit Honest Browser Limitation Callout */}
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200/80 bg-blue-50/70 px-4 py-3.5 text-[#101B32]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" />
        <div className="text-xs leading-relaxed sm:text-sm">
          <p className="font-bold">{t.wizard.software.browserNoticeTitle}</p>
          <p className="mt-0.5 text-slate-700">{t.wizard.software.browserNoticeBody}</p>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label={t.wizard.software.androidVersion}
          placeholder="e.g. Android 14"
          value={form.androidVersion}
          onChange={(e) => update('androidVersion', e.target.value)}
        />
        <TextField
          label={t.wizard.software.storageAvailable}
          placeholder={t.wizard.software.storagePlaceholder}
          value={form.storageAvailable}
          onChange={(e) => update('storageAvailable', e.target.value)}
        />
        <TextField
          label={t.wizard.software.accessibilityServices}
          placeholder={t.wizard.software.accessibilityPlaceholder}
          value={form.accessibilityServices}
          onChange={(e) => update('accessibilityServices', e.target.value)}
        />
        <TextField
          label={t.wizard.software.deviceAdministrators}
          placeholder={t.wizard.software.deviceAdminPlaceholder}
          value={form.deviceAdministrators}
          onChange={(e) => update('deviceAdministrators', e.target.value)}
        />
        <div className="sm:col-span-2">
          <TextField
            label={t.wizard.software.notificationAccess}
            placeholder={t.wizard.software.notificationPlaceholder}
            value={form.notificationAccess}
            onChange={(e) => update('notificationAccess', e.target.value)}
          />
        </div>
        <div className="sm:col-span-2">
          <TextAreaField
            label={t.wizard.software.installedAppsNote}
            placeholder={t.wizard.software.installedAppsPlaceholder}
            rows={3}
            value={form.installedAppsNote}
            onChange={(e) => update('installedAppsNote', e.target.value)}
          />
        </div>
      </div>

      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-[#F5F7FB] p-4">
        <input
          type="checkbox"
          checked={form.selfReportedConfirmed}
          onChange={(e) => update('selfReportedConfirmed', e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#2563EB] accent-[#2563EB]"
        />
        <span className="text-xs leading-relaxed font-medium text-slate-700 sm:text-sm">
          {t.wizard.software.confirmLabel}
        </span>
      </label>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
        <Button variant="secondary" icon={<ArrowLeft className="h-4 w-4" />} onClick={onBack}>
          {t.common.back}
        </Button>
        <Button
          size="lg"
          variant="primary"
          iconRight={<ArrowRight className="h-4 w-4" />}
          onClick={() => void onSaveAndNext(form)}
        >
          {t.common.next}
        </Button>
      </div>
    </Card>
  )
}
