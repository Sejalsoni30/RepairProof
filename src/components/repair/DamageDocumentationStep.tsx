import { ArrowLeft, ArrowRight, Camera, ImagePlus, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useToast } from '../../hooks/useToast'
import { useLanguage } from '../../i18n/LanguageContext'
import { cn } from '../../lib/cn'
import { deleteAttachment, saveAttachment } from '../../lib/db'
import { formatBytes, generateId } from '../../lib/format'
import { blobToDataUrl, compressImageFile } from '../../lib/imageUtils'
import type { DamageAttachment, DamageSeverity, ExistingDamage } from '../../types/repair'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { TextAreaField } from '../ui/Input'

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
  const { t } = useLanguage()
  const { showToast } = useToast()
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [form, setForm] = useState<ExistingDamage>(initialValues)
  const [previews, setPreviews] = useState<Record<string, string>>({})
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    let active = true
    void Promise.all(
      attachments.map(async (att) => [att.id, await blobToDataUrl(att.blob)] as const),
    ).then((pairs) => {
      if (active) {
        setPreviews(Object.fromEntries(pairs))
      }
    })
    return () => {
      active = false
    }
  }, [attachments])

  const damageFields: DamageToggleKey[] = [
    { key: 'screenCracks', label: t.wizard.damage.screenCracks },
    { key: 'bodyScratches', label: t.wizard.damage.bodyScratches },
    { key: 'cameraDamage', label: t.wizard.damage.cameraDamage },
    { key: 'backPanelDamage', label: t.wizard.damage.backPanelDamage },
  ]

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    if (files.length === 0) return

    setUploading(true)
    const added: DamageAttachment[] = []
    try {
      for (const file of files) {
        try {
          const { blob, mimeType, size } = await compressImageFile(file)
          const att: DamageAttachment = {
            id: generateId(),
            recordId,
            fileName: file.name,
            mimeType,
            size,
            blob,
            addedAt: new Date().toISOString(),
          }
          await saveAttachment(att)
          added.push(att)
        } catch (err) {
          const msg = err instanceof Error ? err.message : ''
          if (msg === 'UNSUPPORTED_IMAGE_TYPE') {
            showToast(t.wizard.damage.photoErrorType, 'error')
          } else if (msg === 'IMAGE_TOO_LARGE') {
            showToast(t.wizard.damage.photoErrorSize, 'error')
          } else {
            showToast(t.wizard.damage.photoErrorGeneric, 'error')
          }
        }
      }

      if (added.length > 0) {
        const nextAttachments = [...attachments, ...added]
        onAttachmentsChange(nextAttachments)
        setForm((prev) => ({
          ...prev,
          photoIds: [...prev.photoIds, ...added.map((a) => a.id)],
        }))
        showToast(`${t.wizard.damage.photoUploadedToast} (${added.length})`, 'success')
      }
    } finally {
      setUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleRemovePhoto = async (attId: string) => {
    await deleteAttachment(attId)
    onAttachmentsChange(attachments.filter((a) => a.id !== attId))
    setForm((prev) => ({
      ...prev,
      photoIds: prev.photoIds.filter((id) => id !== attId),
    }))
  }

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
                <div className="mt-3">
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
                    className="min-h-10 w-full rounded-xl border border-amber-200/90 bg-white px-3.5 py-2 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB]"
                  />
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
        rows={3}
        value={form.additionalNotes}
        onChange={(e) => setForm((prev) => ({ ...prev, additionalNotes: e.target.value }))}
      />

      {/* Photo Attachments */}
      <div className="space-y-3 rounded-2xl border border-dashed border-slate-300 bg-[#F5F7FB]/70 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#101B32]">{t.wizard.damage.photosTitle}</h3>
            <p className="mt-0.5 text-xs text-slate-600">{t.wizard.damage.photosSubtitle}</p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={handleFileSelect}
            className="hidden"
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            loading={uploading}
            icon={<ImagePlus className="h-4 w-4 text-[#2563EB]" />}
            onClick={() => fileInputRef.current?.click()}
          >
            {t.wizard.damage.uploadBtn}
          </Button>
        </div>

        <p className="text-[11px] text-slate-500">{t.wizard.damage.uploadHint}</p>

        {attachments.length === 0 ? (
          <p className="rounded-xl bg-white px-4 py-5 text-center text-xs text-slate-500 ring-1 ring-slate-200/70">
            {t.wizard.damage.noPhotos}
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {attachments.map((att) => (
              <div
                key={att.id}
                className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                <div className="aspect-[4/3] w-full bg-slate-100">
                  {previews[att.id] && (
                    <img
                      src={previews[att.id]}
                      alt={att.fileName}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 px-2.5 py-2 text-[11px]">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#101B32]">{att.fileName}</p>
                    <p className="text-slate-500">{formatBytes(att.size)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleRemovePhoto(att.id)}
                    aria-label={t.wizard.damage.removePhoto}
                    className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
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
