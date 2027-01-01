import { ArrowLeft, ArrowRight, Cpu, Info } from 'lucide-react'
import { useState } from 'react'
import {
  ACCESSIBILITY_OPTIONS,
  DEVICE_ADMIN_OPTIONS,
  localizeOptions,
  NOTIFICATION_ACCESS_OPTIONS,
  SOFTWARE_OS_OPTIONS,
  STORAGE_OPTIONS,
} from '../../constants/formPresets'
import { useLanguage } from '../../i18n/LanguageContext'
import type { SoftwareSnapshot } from '../../types/repair'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { TextAreaField } from '../ui/Input'
import { SelectWithOther } from '../ui/SelectWithOther'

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
  const { lang, t } = useLanguage()
  const [form, setForm] = useState<SoftwareSnapshot>({
    ...initialValues,
    androidVersion: initialValues.androidVersion || fallbackAndroidVersion,
  })

  const update = <K extends keyof SoftwareSnapshot>(key: K, value: SoftwareSnapshot[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const otherLabel = t.wizard.device.otherOption
  const selectPrompt = lang === 'hi' ? 'विकल्प चुनें...' : 'Select an option...'
  const specifyLabel = lang === 'hi' ? 'अपना विवरण लिखें' : 'Specify custom value'

  return (
    <Card className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-ink)]">
            <Cpu className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)] sm:text-xl">
              {t.wizard.software.title}
            </h2>
            <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
              {t.wizard.software.subtitle}
            </p>
          </div>
        </div>
        <Badge tone="cyan">{t.common.userReportedBadge}</Badge>
      </div>

      {/* Explicit Honest Browser Limitation Callout */}
      <div className="flex items-start gap-3 rounded-2xl border border-[var(--primary-soft-border)] bg-[var(--primary-soft)] px-4 py-3.5 text-[var(--text-primary)]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--primary-ink)]" />
        <div className="text-xs leading-relaxed sm:text-sm">
          <p className="font-bold">{t.wizard.software.browserNoticeTitle}</p>
          <p className="mt-0.5 text-[var(--text-secondary)]">{t.wizard.software.browserNoticeBody}</p>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <SelectWithOther
          id="sw-os"
          label={t.wizard.software.androidVersion}
          options={localizeOptions(SOFTWARE_OS_OPTIONS, lang)}
          value={form.androidVersion}
          onChange={(v) => update('androidVersion', v)}
          selectPlaceholder={selectPrompt}
          otherLabel={otherLabel}
          customLabel={specifyLabel}
          customPlaceholder="e.g. Android 14 (Custom UI)"
        />
        <SelectWithOther
          id="sw-storage"
          label={t.wizard.software.storageAvailable}
          options={localizeOptions(STORAGE_OPTIONS, lang)}
          value={form.storageAvailable}
          onChange={(v) => update('storageAvailable', v)}
          selectPlaceholder={selectPrompt}
          otherLabel={otherLabel}
          customLabel={specifyLabel}
          customPlaceholder={t.wizard.software.storagePlaceholder}
        />
        <SelectWithOther
          id="sw-accessibility"
          label={t.wizard.software.accessibilityServices}
          options={localizeOptions(ACCESSIBILITY_OPTIONS, lang)}
          value={form.accessibilityServices}
          onChange={(v) => update('accessibilityServices', v)}
          selectPlaceholder={selectPrompt}
          otherLabel={otherLabel}
          customLabel={specifyLabel}
          customPlaceholder={t.wizard.software.accessibilityPlaceholder}
        />
        <SelectWithOther
          id="sw-admin"
          label={t.wizard.software.deviceAdministrators}
          options={localizeOptions(DEVICE_ADMIN_OPTIONS, lang)}
          value={form.deviceAdministrators}
          onChange={(v) => update('deviceAdministrators', v)}
          selectPlaceholder={selectPrompt}
          otherLabel={otherLabel}
          customLabel={specifyLabel}
          customPlaceholder={t.wizard.software.deviceAdminPlaceholder}
        />
        <div className="sm:col-span-2">
          <SelectWithOther
            id="sw-notification"
            label={t.wizard.software.notificationAccess}
            options={localizeOptions(NOTIFICATION_ACCESS_OPTIONS, lang)}
            value={form.notificationAccess}
            onChange={(v) => update('notificationAccess', v)}
            selectPlaceholder={selectPrompt}
            otherLabel={otherLabel}
            customLabel={specifyLabel}
            customPlaceholder={t.wizard.software.notificationPlaceholder}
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

      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-4">
        <input
          type="checkbox"
          checked={form.selfReportedConfirmed}
          onChange={(e) => update('selfReportedConfirmed', e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--primary)]"
        />
        <span className="text-xs leading-relaxed font-medium text-[var(--text-secondary)] sm:text-sm">
          {t.wizard.software.confirmLabel}
        </span>
      </label>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-5">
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
