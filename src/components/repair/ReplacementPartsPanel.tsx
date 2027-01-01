import { Cpu, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useLanguage } from '../../i18n/LanguageContext'
import { formatINR, generateId } from '../../lib/format'
import type { PartOrigin, ReplacementPartEntry } from '../../types/repair'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { SelectField, TextField } from '../ui/Input'

interface ReplacementPartsPanelProps {
  parts: ReplacementPartEntry[]
  defaultInstaller?: string
  readOnly?: boolean
  onSaveParts?: (next: ReplacementPartEntry[], addedSummary?: string) => Promise<void>
}

const ORIGIN_LABELS: Record<PartOrigin, { en: string; hi: string }> = {
  oem_genuine: { en: 'OEM / Service Center Original', hi: 'ओरिजिनल / OEM पार्ट' },
  compatible_aftermarket: { en: 'Compatible / Aftermarket', hi: 'कम्पैटिबल / आफ्टरमार्केट' },
  refurbished: { en: 'Refurbished / Tested Pull', hi: 'रीफर्बिश्ड / टेस्टेड पार्ट' },
  customer_supplied: { en: 'Customer-Supplied Part', hi: 'ग्राहक द्वारा लाया गया पार्ट' },
}

export function ReplacementPartsPanel({
  parts,
  defaultInstaller = 'Repair Shop',
  readOnly = false,
  onSaveParts,
}: ReplacementPartsPanelProps) {
  const { lang } = useLanguage()
  const [partName, setPartName] = useState('')
  const [origin, setOrigin] = useState<PartOrigin>('compatible_aftermarket')
  const [serialOrBatch, setSerialOrBatch] = useState('')
  const [cost, setCost] = useState('')
  const [warrantyMonths, setWarrantyMonths] = useState('3')
  const [installedBy, setInstalledBy] = useState(defaultInstaller)
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!partName.trim() || !onSaveParts) return
    setBusy(true)
    try {
      const entry: ReplacementPartEntry = {
        id: generateId(),
        partName: partName.trim(),
        origin,
        serialOrBatch: serialOrBatch.trim(),
        cost: cost.trim(),
        warrantyMonths: Math.max(0, Number.parseInt(warrantyMonths, 10) || 0),
        installedAt: new Date().toISOString(),
        installedBy: installedBy.trim() || defaultInstaller,
        notes: notes.trim(),
      }
      await onSaveParts([...parts, entry], `Part logged: ${entry.partName} (${ORIGIN_LABELS[entry.origin].en})`)
      setPartName('')
      setSerialOrBatch('')
      setCost('')
      setNotes('')
    } finally {
      setBusy(false)
    }
  }

  const handleRemove = async (id: string) => {
    if (!onSaveParts) return
    setBusy(true)
    try {
      await onSaveParts(parts.filter((p) => p.id !== id))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[var(--border)] pb-3">
        <div className="flex items-start gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-ink)]">
            <Cpu className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              {lang === 'hi'
                ? 'बदले गए पुर्ज़ों का विवरण (Replacement Parts Log)'
                : 'Replacement Parts Documentation'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {lang === 'hi'
                ? 'लगाए गए नए हिस्से की श्रेणी (Original vs Compatible), सीरियल नंबर और पार्ट वारंटी दर्ज करें।'
                : 'Document installed components, OEM vs compatible origin, batch/serial references, and component warranty.'}
            </p>
          </div>
        </div>
        <Badge tone="blue">{parts.length}</Badge>
      </div>

      {!readOnly && onSaveParts && (
        <form
          onSubmit={handleAdd}
          className="grid gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)] p-4 sm:grid-cols-12"
        >
          <div className="sm:col-span-5">
            <TextField
              label={lang === 'hi' ? 'पार्ट का नाम' : 'Part name'}
              placeholder="e.g. OLED Display Assembly"
              required
              value={partName}
              onChange={(e) => setPartName(e.target.value)}
            />
          </div>
          <div className="sm:col-span-4">
            <SelectField
              label={lang === 'hi' ? 'पार्ट गुणवत्ता / स्रोत' : 'Part origin'}
              value={origin}
              onChange={(e) => setOrigin(e.target.value as PartOrigin)}
            >
              {(Object.keys(ORIGIN_LABELS) as PartOrigin[]).map((key) => (
                <option key={key} value={key}>
                  {lang === 'hi' ? ORIGIN_LABELS[key].hi : ORIGIN_LABELS[key].en}
                </option>
              ))}
            </SelectField>
          </div>
          <div className="sm:col-span-3">
            <TextField
              label={lang === 'hi' ? 'कीमत (₹)' : 'Cost (₹)'}
              inputMode="decimal"
              placeholder="e.g. 2800"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
            />
          </div>
          <div className="sm:col-span-4">
            <TextField
              label={lang === 'hi' ? 'बैच / सीरियल (वैकल्पिक)' : 'Batch / Serial # (optional)'}
              placeholder="e.g. SN-DSP-9421"
              value={serialOrBatch}
              onChange={(e) => setSerialOrBatch(e.target.value)}
            />
          </div>
          <div className="sm:col-span-3">
            <TextField
              label={lang === 'hi' ? 'पार्ट वारंटी (महीने)' : 'Part warranty (months)'}
              type="number"
              min={0}
              max={60}
              value={warrantyMonths}
              onChange={(e) => setWarrantyMonths(e.target.value)}
            />
          </div>
          <div className="sm:col-span-5">
            <TextField
              label={lang === 'hi' ? 'तकनीशियन / द्वारा लगाया गया' : 'Installed / logged by'}
              value={installedBy}
              onChange={(e) => setInstalledBy(e.target.value)}
            />
          </div>
          <div className="sm:col-span-9">
            <TextField
              label={lang === 'hi' ? 'नोट्स (वैकल्पिक)' : 'Part notes (optional)'}
              placeholder="e.g. Original frame adhesive applied, TruTone retained"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
          <div className="flex items-end sm:col-span-3">
            <Button
              type="submit"
              size="md"
              variant="primary"
              loading={busy}
              icon={<Plus className="h-4 w-4" />}
              className="w-full"
            >
              {lang === 'hi' ? 'पार्ट जोड़ें' : 'Log Part'}
            </Button>
          </div>
        </form>
      )}

      {parts.length === 0 ? (
        <p className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] px-4 py-4 text-center text-xs text-[var(--text-muted)]">
          {lang === 'hi'
            ? 'अभी कोई बदला हुआ पुर्ज़ा दर्ज नहीं है।'
            : 'No replacement parts have been documented for this repair yet.'}
        </p>
      ) : (
        <div className="space-y-2.5">
          {parts.map((part) => (
            <div
              key={part.id}
              className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3.5 text-xs"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-[var(--text-primary)]">
                    {part.partName}
                  </span>
                  <Badge tone={part.origin === 'oem_genuine' ? 'emerald' : 'slate'}>
                    {lang === 'hi' ? ORIGIN_LABELS[part.origin].hi : ORIGIN_LABELS[part.origin].en}
                  </Badge>
                  {part.warrantyMonths > 0 && (
                    <Badge tone="blue">{part.warrantyMonths} mo warranty</Badge>
                  )}
                </div>
                <p className="text-[var(--text-secondary)]">
                  {part.serialOrBatch && <span>Batch/SN: {part.serialOrBatch} · </span>}
                  <span>Logged by: {part.installedBy}</span>
                  {part.cost && (
                    <span> · Cost: {formatINR(part.cost)}</span>
                  )}
                </p>
                {part.notes && <p className="text-[var(--text-muted)]">{part.notes}</p>}
              </div>

              {!readOnly && onSaveParts && (
                <button
                  type="button"
                  onClick={() => void handleRemove(part.id)}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger)]"
                  aria-label="Remove part"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}
