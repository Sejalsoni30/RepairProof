import { Eye, Film, ImagePlus, Trash2, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useToast } from '../../hooks/useToast'
import { useLanguage } from '../../i18n/LanguageContext'
import { removeEvidenceItem, saveEvidenceItem, updateEvidenceItem } from '../../lib/dataService'
import { formatBytes } from '../../lib/format'
import { isVideoMimeType, processEvidenceFile } from '../../lib/imageUtils'
import type { DamageAttachment, EvidenceCategory, EvidencePhase } from '../../types/repair'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { SelectField } from '../ui/Input'

interface EvidenceManagerProps {
  recordId: string
  phase: EvidencePhase
  uploadedBy: 'customer' | 'shop'
  items: DamageAttachment[]
  readOnly?: boolean
  onChange: (nextAll: DamageAttachment[]) => void
}

const CATEGORIES: Array<{ value: EvidenceCategory; en: string; hi: string }> = [
  { value: 'screen', en: 'Screen / Display', hi: 'स्क्रीन / डिस्प्ले' },
  { value: 'body', en: 'Body / Frame', hi: 'बॉडी / फ्रेम' },
  { value: 'camera', en: 'Camera Lens', hi: 'कैमरा लेंस' },
  { value: 'back_panel', en: 'Back Panel', hi: 'बैक पैनल' },
  { value: 'port', en: 'Charging / Port', hi: 'चार्जिंग / पोर्ट' },
  { value: 'other', en: 'Other', hi: 'अन्य' },
]

export function EvidenceManager({
  recordId,
  phase,
  uploadedBy,
  items,
  readOnly = false,
  onChange,
}: EvidenceManagerProps) {
  const { lang, t } = useLanguage()
  const { showToast } = useToast()
  const fileRef = useRef<HTMLInputElement | null>(null)

  const [category, setCategory] = useState<EvidenceCategory>('body')
  const [description, setDescription] = useState('')
  const [uploading, setUploading] = useState(false)
  const [previews, setPreviews] = useState<Record<string, string>>({})
  const [lightbox, setLightbox] = useState<DamageAttachment | null>(null)

  const filtered = useMemo(() => items.filter((i) => i.phase === phase), [items, phase])

  useEffect(() => {
    const urls: Record<string, string> = {}
    for (const att of filtered) {
      urls[att.id] = URL.createObjectURL(att.blob)
    }
    const timer = window.setTimeout(() => {
      setPreviews(urls)
    }, 0)
    return () => {
      window.clearTimeout(timer)
      for (const u of Object.values(urls)) {
        URL.revokeObjectURL(u)
      }
    }
  }, [filtered])

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    if (files.length === 0) return

    setUploading(true)
    const created: DamageAttachment[] = []
    try {
      for (const file of files) {
        try {
          const { blob, mimeType, size } = await processEvidenceFile(file)
          const saved = await saveEvidenceItem({
            recordId,
            fileName: file.name,
            mimeType,
            size,
            blob,
            phase,
            category,
            description: description.trim(),
            uploadedBy,
          })
          created.push(saved)
        } catch (err) {
          const msg = err instanceof Error ? err.message : ''
          if (msg === 'UNSUPPORTED_IMAGE_TYPE') {
            showToast(
              lang === 'hi'
                ? 'केवल JPG, PNG, WebP फोटो या MP4/WebM वीडियो चुनें।'
                : 'Unsupported format. Use JPG, PNG, WebP photos or MP4/WebM video.',
              'error',
            )
          } else if (msg === 'IMAGE_TOO_LARGE') {
            showToast(t.wizard.damage.photoErrorSize, 'error')
          } else if (msg === 'VIDEO_TOO_LARGE') {
            showToast(
              lang === 'hi'
                ? 'वीडियो फ़ाइल 25 MB से छोटी होनी चाहिए।'
                : 'Video file exceeds 25 MB limit. Please upload a shorter clip.',
              'error',
            )
          } else {
            showToast(t.wizard.damage.photoErrorGeneric, 'error')
          }
        }
      }
      if (created.length > 0) {
        onChange([...items, ...created])
        setDescription('')
        showToast(
          lang === 'hi'
            ? `${created.length} साक्ष्य फ़ाइलें जोड़ी गईं`
            : `${created.length} evidence item(s) added`,
          'success',
        )
      }
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const handleRemove = async (att: DamageAttachment) => {
    await removeEvidenceItem(att)
    onChange(items.filter((x) => x.id !== att.id))
  }

  const handleUpdateDesc = async (att: DamageAttachment, nextDesc: string) => {
    const updated = await updateEvidenceItem({ ...att, description: nextDesc })
    onChange(items.map((x) => (x.id === updated.id ? updated : x)))
  }

  const getCategoryLabel = (val: EvidenceCategory) => {
    const found = CATEGORIES.find((c) => c.value === val)
    return found ? (lang === 'hi' ? found.hi : found.en) : val
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge tone={phase === 'before' ? 'blue' : 'emerald'}>
            {phase === 'before'
              ? lang === 'hi'
                ? 'पहले के साक्ष्य'
                : 'Before Evidence'
              : lang === 'hi'
                ? 'बाद के साक्ष्य'
                : 'After Evidence'}
          </Badge>
          <span className="text-xs font-semibold text-[var(--text-muted)]">
            {filtered.length}{' '}
            {lang === 'hi' ? 'फ़ाइलें' : filtered.length === 1 ? 'file' : 'files'}
          </span>
        </div>
      </div>

      {!readOnly && (
        <div className="grid gap-3 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-secondary)] p-4 sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-4">
            <SelectField
              label={lang === 'hi' ? 'श्रेणी' : 'Category'}
              value={category}
              onChange={(e) => setCategory(e.target.value as EvidenceCategory)}
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {lang === 'hi' ? c.hi : c.en}
                </option>
              ))}
            </SelectField>
          </div>
          <div className="space-y-1.5 sm:col-span-5">
            <label className="block text-sm font-semibold text-[var(--text-primary)]">
              {lang === 'hi' ? 'विवरण (वैकल्पिक)' : 'Description (optional)'}
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                lang === 'hi'
                  ? 'जैसे: टच रिस्पॉन्स वीडियो या कोने की खरोंच'
                  : 'e.g. Touch screen clip or scuff near corner'
              }
              className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-input)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)]"
            />
          </div>
          <div className="sm:col-span-3">
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
              multiple
              onChange={handleUpload}
              className="hidden"
            />
            <Button
              type="button"
              size="md"
              variant="primary"
              loading={uploading}
              icon={<ImagePlus className="h-4 w-4" />}
              onClick={() => fileRef.current?.click()}
              className="w-full"
            >
              {lang === 'hi' ? 'फोटो / वीडियो जोड़ें' : 'Add Photo / Video'}
            </Button>
          </div>
          <p className="text-[11px] text-[var(--text-muted)] sm:col-span-12">
            {lang === 'hi'
              ? 'JPG, PNG, WebP (अधिकतम 12 MB) या छोटे MP4/WebM वीडियो (अधिकतम 25 MB) चुनें।'
              : 'Supports JPG, PNG, WebP photos (up to 12 MB) and short MP4 / WebM condition clips (up to 25 MB).'}
          </p>
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-5 text-center text-xs text-[var(--text-muted)]">
          {lang === 'hi'
            ? 'इस चरण के लिए अभी कोई फोटो या वीडियो नहीं जुड़ा है।'
            : 'No evidence photos or videos uploaded for this phase yet.'}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((att) => {
            const isVideo = isVideoMimeType(att.mimeType)
            return (
              <div
                key={att.id}
                className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs"
              >
                <div className="group relative aspect-[4/3] w-full bg-[var(--surface-secondary)]">
                  {previews[att.id] &&
                    (isVideo ? (
                      <video
                        src={previews[att.id]}
                        controls
                        playsInline
                        preload="metadata"
                        className="h-full w-full bg-[#111827] object-cover"
                      />
                    ) : (
                      <img
                        src={previews[att.id]}
                        alt={att.description || att.fileName}
                        className="h-full w-full object-cover"
                      />
                    ))}
                  {isVideo && (
                    <span className="pointer-events-none absolute top-2 left-2 inline-flex items-center gap-1 rounded-md bg-[#111827]/85 px-2 py-0.5 text-[10px] font-bold text-[#34D399]">
                      <Film className="h-3 w-3" />
                      VIDEO
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setLightbox(att)}
                    className="absolute right-2 bottom-2 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-[#111827]/85 text-white transition hover:bg-[#047857]"
                    aria-label="Preview media"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                </div>
                <div className="space-y-2 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <Badge tone="slate">{getCategoryLabel(att.category)}</Badge>
                    <span className="text-[10px] font-semibold text-[var(--text-muted)] uppercase">
                      {att.uploadedBy} · {formatBytes(att.size)}
                    </span>
                  </div>
                  {!readOnly ? (
                    <input
                      type="text"
                      defaultValue={att.description}
                      onBlur={(e) => {
                        if (e.target.value !== att.description) {
                          void handleUpdateDesc(att, e.target.value)
                        }
                      }}
                      placeholder={lang === 'hi' ? 'विवरण जोड़ें...' : 'Add description...'}
                      className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-secondary)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--primary)] focus:bg-[var(--surface-input)]"
                    />
                  ) : (
                    att.description && (
                      <p className="text-xs leading-snug text-[var(--text-secondary)]">
                        {att.description}
                      </p>
                    )
                  )}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="truncate text-[11px] text-[var(--text-muted)]">
                      {att.fileName}
                    </span>
                    {!readOnly && (
                      <button
                        type="button"
                        onClick={() => void handleRemove(att)}
                        className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] transition hover:bg-[var(--danger-bg)] hover:text-[var(--danger)]"
                        aria-label={t.wizard.damage.removePhoto}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Lightbox Modal */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/85 p-4 backdrop-blur-xs"
          onClick={() => setLightbox(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative flex max-h-[calc(100dvh-2rem)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-elevated)]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightbox(null)}
              className="absolute top-3 right-3 z-10 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[var(--surface-secondary)] text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
              aria-label="Close preview"
            >
              <X className="h-5 w-5" />
            </button>
            {isVideoMimeType(lightbox.mimeType) ? (
              <video
                src={previews[lightbox.id]}
                controls
                autoPlay
                playsInline
                className="min-h-0 max-h-[calc(100dvh-9rem)] w-full rounded-xl bg-[#111827]"
              />
            ) : (
              <img
                src={previews[lightbox.id]}
                alt={lightbox.description || lightbox.fileName}
                className="min-h-0 max-h-[calc(100dvh-9rem)] w-full rounded-xl bg-[var(--surface-secondary)] object-contain"
              />
            )}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-bold text-[var(--text-primary)]">{lightbox.fileName}</p>
                {lightbox.description && (
                  <p className="text-[var(--text-secondary)]">{lightbox.description}</p>
                )}
              </div>
              <Badge tone={lightbox.phase === 'before' ? 'blue' : 'emerald'}>
                {getCategoryLabel(lightbox.category)}
              </Badge>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
