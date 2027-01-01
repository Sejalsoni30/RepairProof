import { CheckCircle2, ShieldAlert, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { useLanguage } from '../../i18n/LanguageContext'
import { formatDateTime } from '../../lib/format'
import { getWarrantyStatus } from '../../lib/lifecycle'
import type { WarrantyInfo } from '../../types/repair'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { TextAreaField, TextField } from '../ui/Input'

interface WarrantyPanelProps {
  warranty?: WarrantyInfo
  defaultProvider: string
  readOnly?: boolean
  onSaveWarranty?: (next: WarrantyInfo) => Promise<void>
}

const PRESET_DAYS = [30, 90, 180] as const

export function WarrantyPanel({
  warranty,
  defaultProvider,
  readOnly = false,
  onSaveWarranty,
}: WarrantyPanelProps) {
  const { lang } = useLanguage()
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)

  const [enabled, setEnabled] = useState<boolean>(warranty?.enabled ?? false)
  const [durationDays, setDurationDays] = useState<number>(warranty?.durationDays ?? 90)
  const [providerName, setProviderName] = useState<string>(
    warranty?.providerName || defaultProvider || 'Repair Shop',
  )
  const [coveredScope, setCoveredScope] = useState<string>(
    warranty?.coveredScope ??
      'Replaced component functionality & installation workmanship',
  )
  const [exclusions, setExclusions] = useState<string>(
    warranty?.exclusions ??
      'Excludes fresh physical drops, liquid damage, or unsealed tampering after pickup.',
  )

  const statusInfo = getWarrantyStatus(warranty)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!onSaveWarranty) return
    setBusy(true)
    try {
      const start = warranty?.startsAt || new Date().toISOString()
      const expires = enabled
        ? new Date(new Date(start).getTime() + durationDays * 24 * 3600 * 1000).toISOString()
        : undefined
      await onSaveWarranty({
        enabled,
        durationDays: enabled ? Math.max(1, durationDays) : 0,
        providerName: providerName.trim() || defaultProvider || 'Repair Shop',
        coveredScope: coveredScope.trim(),
        exclusions: exclusions.trim(),
        startsAt: enabled ? start : undefined,
        expiresAt: expires,
      })
      setEditing(false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] pb-3">
        <div className="flex items-start gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-ink)]">
            <ShieldCheck className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              {lang === 'hi' ? 'रिपेयर वारंटी विवरण' : 'Repair & Parts Warranty'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {lang === 'hi'
                ? 'शॉप द्वारा दी गई सर्विस वारंटी अवधि, कवरेज और शर्तें दर्ज करें।'
                : 'Document repair shop warranty duration, covered components, and exclusions.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {statusInfo.state === 'active' ? (
            <Badge tone="emerald">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {lang === 'hi'
                ? `सक्रिय · ${statusInfo.daysRemaining} दिन शेष`
                : `Active · ${statusInfo.daysRemaining} days left`}
            </Badge>
          ) : statusInfo.state === 'expired' ? (
            <Badge tone="amber">
              <ShieldAlert className="h-3.5 w-3.5" />
              {lang === 'hi' ? 'वारंटी समाप्त' : 'Warranty Expired'}
            </Badge>
          ) : (
            <Badge tone="slate">
              {lang === 'hi' ? 'कोई वारंटी दर्ज नहीं' : 'No Warranty Recorded'}
            </Badge>
          )}
          {!readOnly && onSaveWarranty && (
            <Button size="sm" variant="outline" onClick={() => setEditing((v) => !v)}>
              {editing
                ? lang === 'hi'
                  ? 'बंद करें'
                  : 'Close'
                : warranty?.enabled
                  ? lang === 'hi'
                    ? 'वारंटी बदलें'
                    : 'Update Warranty'
                  : lang === 'hi'
                    ? 'वारंटी जोड़ें'
                    : 'Add Warranty Terms'}
            </Button>
          )}
        </div>
      </div>

      {!editing && warranty?.enabled && (
        <div className="grid gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)] p-4 text-xs sm:grid-cols-2">
          <div>
            <p className="text-[10px] font-bold text-[var(--text-muted)] uppercase">
              {lang === 'hi' ? 'अवधि व प्रदाता' : 'Coverage & Issuer'}
            </p>
            <p className="mt-1 text-sm font-bold text-[var(--text-primary)]">
              {warranty.durationDays} Days · {warranty.providerName}
            </p>
            {warranty.expiresAt && (
              <p className="mt-0.5 text-[var(--text-secondary)]">
                {lang === 'hi' ? 'समाप्ति तिथि:' : 'Valid until:'}{' '}
                {formatDateTime(warranty.expiresAt, lang)}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            {warranty.coveredScope && (
              <p className="text-[var(--text-primary)]">
                <strong>{lang === 'hi' ? 'कवरेज:' : 'Covered:'}</strong> {warranty.coveredScope}
              </p>
            )}
            {warranty.exclusions && (
              <p className="text-[var(--text-secondary)]">
                <strong>{lang === 'hi' ? 'शर्तें / अपवाद:' : 'Exclusions:'}</strong>{' '}
                {warranty.exclusions}
              </p>
            )}
          </div>
        </div>
      )}

      {editing && !readOnly && onSaveWarranty && (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-[var(--primary-soft-border)] bg-[var(--surface-secondary)] p-4"
        >
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-bold text-[var(--text-primary)]">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="h-4.5 w-4.5 accent-[var(--primary)]"
            />
            <span>
              {lang === 'hi'
                ? 'इस रिपेयर पर शॉप सर्विस वारंटी लागू है'
                : 'Service / Parts Warranty Provided by Repair Shop'}
            </span>
          </label>

          {enabled && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[var(--text-secondary)]">
                  {lang === 'hi' ? 'अवधि चुनें:' : 'Quick duration:'}
                </span>
                {PRESET_DAYS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDurationDays(d)}
                    className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-bold transition ${
                      durationDays === d
                        ? 'bg-[var(--primary)] text-white'
                        : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {d} Days
                  </button>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  label={lang === 'hi' ? 'वारंटी दिन' : 'Duration (days)'}
                  type="number"
                  min={1}
                  max={1825}
                  value={String(durationDays)}
                  onChange={(e) =>
                    setDurationDays(Math.max(1, Number.parseInt(e.target.value, 10) || 1))
                  }
                />
                <TextField
                  label={lang === 'hi' ? 'वारंटी प्रदाता शॉप' : 'Issued by'}
                  value={providerName}
                  onChange={(e) => setProviderName(e.target.value)}
                />
                <div className="sm:col-span-2">
                  <TextAreaField
                    label={lang === 'hi' ? 'वारंटी में क्या शामिल है' : 'Covered parts / workmanship'}
                    rows={2}
                    value={coveredScope}
                    onChange={(e) => setCoveredScope(e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <TextAreaField
                    label={lang === 'hi' ? 'वारंटी शर्तें व अपवाद' : 'Exclusions / standard terms'}
                    rows={2}
                    value={exclusions}
                    onChange={(e) => setExclusions(e.target.value)}
                  />
                </div>
              </div>
            </>
          )}

          <div className="flex justify-end gap-2">
            <Button size="sm" variant="secondary" onClick={() => setEditing(false)}>
              {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
            </Button>
            <Button type="submit" size="sm" variant="primary" loading={busy}>
              {lang === 'hi' ? 'वारंटी सहेजें' : 'Save Warranty'}
            </Button>
          </div>
        </form>
      )}
    </Card>
  )
}
