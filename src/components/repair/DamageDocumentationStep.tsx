import { ArrowLeft, ArrowRight, Camera } from 'lucide-react'
import { useState } from 'react'
import { DAMAGE_LOCATION_OPTIONS, localizeOptions } from '../../constants/formPresets'
import { useLanguage } from '../../i18n/LanguageContext'
import { cn } from '../../lib/cn'
import type { DamageAttachment, DamageSeverity, ExistingDamage } from '../../types/repair'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { SelectField, TextAreaField } from '../ui/Input'
import { EvidenceManager } from './EvidenceManager'

interface DamageDocumentationStepProps {
  recordId: string
  initialValues: ExistingDamage
  attachments: DamageAttachment[]
  onAttachmentsChange: (next: DamageAttachment[]) => void
  onBack: () => void
  onSaveAndNext: (values: ExistingDamage) => Promise<void>
}

interface DamageToggleKey {
  key: 'screenCracks' | 'bodyScratches' | 'cameraDamage' | 'backPanelDamage'
  label: string
}

export function DamageDocumentationStep({
  recordId,
  initialValues,
  attachments,
  onAttachmentsChange,
  onBack,
  onSaveAndNext,
}: DamageDocumentationStepProps) {
  const { lang, t } = useLanguage()
  const [form, setForm] = useState<ExistingDamage>(initialValues)
  const locationOptions = localizeOptions(DAMAGE_LOCATION_OPTIONS, lang)

  const damageFields: DamageToggleKey[] = [
    { key: 'screenCracks', label: t.wizard.damage.screenCracks },
    { key: 'bodyScratches', label: t.wizard.damage.bodyScratches },
    { key: 'cameraDamage', label: t.wizard.damage.cameraDamage },
    { key: 'backPanelDamage', label: t.wizard.damage.backPanelDamage },
  ]

  const severities: Array<{ value: DamageSeverity; label: string }> = [
    { value: 'minor', label: t.common.minor },
    { value: 'moderate', label: t.common.moderate },
    { value: 'severe', label: t.common.severe },
  ]

  return (
    <Card className="space-y-6">
      <div className="flex items-start gap-3 border-b border-slate-100 pb-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
          <Camera className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#101B32] sm:text-xl">{t.wizard.damage.title}</h2>
          <p className="mt-0.5 text-sm text-slate-600">{t.wizard.damage.subtitle}</p>
        </div>
      </div>

      {/* Structured Physical Damage Items */}
      <div className="space-y-3">
        {damageFields.map(({ key, label }) => {
          const item = form[key]
          return (
            <div
              key={key}
              className={cn(
                'rounded-2xl border p-4 transition',
                item.present
                  ? 'border-amber-200 bg-amber-50/40'
                  : 'border-slate-200 bg-[#F5F7FB]/50',
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm font-bold text-[#101B32]">
                  <input
                    type="checkbox"
                    checked={item.present}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        [key]: { ...prev[key], present: e.target.checked },
                      }))
                    }
                    className="h-4.5 w-4.5 rounded border-slate-300 accent-[#2563EB]"
                  />
                  <span>{label}</span>
                </label>

                {item.present && (
                  <div className="flex items-center gap-1.5">
                    <span className="mr-1 text-xs font-medium text-slate-500">
                      {t.wizard.damage.severityLabel}:
                    </span>
                    {severities.map((sev) => (
                      <button
                        key={sev.value}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            [key]: { ...prev[key], severity: sev.value },
                          }))
                        }
                        className={cn(
                          'cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition',
                          item.severity === sev.value
                            ? 'bg-[#101B32] text-white'
                            : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50',
                        )}
                      >
                        {sev.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {item.present && (
                <div className="mt-3 grid gap-2.5 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <SelectField
                      aria-label="Damage location preset"
                      value=""
                      onChange={(e) => {
                        const loc = e.target.value
                        if (!loc) return
                        setForm((prev) => ({
                          ...prev,
                          [key]: {
                            ...prev[key],
                            notes: prev[key].notes ? `${loc} — ${prev[key].notes}` : loc,
                          },
                        }))
                      }}
                    >
                      <option value="">
                        {lang === 'hi' ? 'स्थान चुनें (वैकल्पिक)...' : 'Quick location preset...'}
                      </option>
                      {locationOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </SelectField>
                  </div>
                  <div className="sm:col-span-7">
                    <input
                      type="text"
                      placeholder={t.wizard.damage.itemNotesPlaceholder}
                      value={item.notes}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          [key]: { ...prev[key], notes: e.target.value },
                        }))
                      }
                      className="min-h-11 w-full rounded-xl border border-amber-200/90 bg-white px-3.5 py-2 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB]"
                    />
                  </div>
                </div>
              )}
            </div>
          )
        })}

        {/* Other existing defects */}
        <div
          className={cn(
            'rounded-2xl border p-4 transition',
            form.otherDefects.present
              ? 'border-amber-200 bg-amber-50/40'
              : 'border-slate-200 bg-[#F5F7FB]/50',
          )}
        >
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-bold text-[#101B32]">
            <input
              type="checkbox"
              checked={form.otherDefects.present}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  otherDefects: { ...prev.otherDefects, present: e.target.checked },
                }))
              }
              className="h-4.5 w-4.5 rounded border-slate-300 accent-[#2563EB]"
            />
            <span>{t.wizard.damage.otherDefects}</span>
          </label>
          {form.otherDefects.present && (
            <input
              type="text"
              placeholder={t.wizard.damage.itemNotesPlaceholder}
              value={form.otherDefects.notes}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  otherDefects: { ...prev.otherDefects, notes: e.target.value },
                }))
              }
              className="mt-3 min-h-10 w-full rounded-xl border border-amber-200/90 bg-white px-3.5 py-2 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB]"
            />
          )}
        </div>
      </div>

      {/* Additional notes */}
      <TextAreaField
        label={t.wizard.damage.additionalNotes}
        placeholder={t.wizard.damage.additionalNotesPlaceholder}
        rows={2}
        value={form.additionalNotes}
        onChange={(e) => setForm((prev) => ({ ...prev, additionalNotes: e.target.value }))}
      />

      {/* Upgraded Categorized Evidence Manager */}
      <div className="space-y-2 border-t border-slate-100 pt-5">
        <h3 className="text-sm font-bold text-[#101B32]">{t.wizard.damage.photosTitle}</h3>
        <p className="text-xs text-slate-600">{t.wizard.damage.photosSubtitle}</p>
        <div className="pt-2">
          <EvidenceManager
            recordId={recordId}
            phase="before"
            uploadedBy="customer"
            items={attachments}
            onChange={onAttachmentsChange}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
        <Button variant="secondary" icon={<ArrowLeft className="h-4 w-4" />} onClick={onBack}>
          {t.common.back}
        </Button>
        <Button
          size="lg"
          variant="primary"
          iconRight={<ArrowRight className="h-4 w-4" />}
          onClick={() => void onSaveAndNext({ ...form, photoIds: attachments.map((a) => a.id) })}
        >
          {t.common.next}
        </Button>
      </div>
    </Card>
  )
}
