import { Check, Clock, Copy, ExternalLink, Info, QrCode, RefreshCw, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useToast } from '../../hooks/useToast'
import { useLanguage } from '../../i18n/LanguageContext'
import { formatDateTime } from '../../lib/format'
import { generateShareToken, isShareLinkActive, isShareLinkExpired } from '../../lib/lifecycle'
import { buildShopPortalUrl, generateQrDataUrl } from '../../lib/qr'
import { isSupabaseConfigured } from '../../lib/supabase'
import type { RepairRecord } from '../../types/repair'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'

interface ShareInviteModalProps {
  open: boolean
  record: RepairRecord
  onClose: () => void
  onUpdateRecord: (patch: Partial<RepairRecord>) => Promise<void>
}

type ExpiryOption = '24h' | '7d' | '30d' | 'never'

function computeExpiryIso(opt: ExpiryOption): string | undefined {
  if (opt === 'never') return undefined
  const hours = opt === '24h' ? 24 : opt === '7d' ? 24 * 7 : 24 * 30
  return new Date(Date.now() + hours * 3600 * 1000).toISOString()
}

export function ShareInviteModal({
  open,
  record,
  onClose,
  onUpdateRecord,
}: ShareInviteModalProps) {
  const { lang } = useLanguage()
  const { showToast } = useToast()

  const [qrDataUrl, setQrDataUrl] = useState('')
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)
  const [expiryChoice, setExpiryChoice] = useState<ExpiryOption>('7d')

  const inviteUrl = buildShopPortalUrl(record.shareToken)
  const active = isShareLinkActive(record)
  const expired = isShareLinkExpired(record)

  useEffect(() => {
    if (!open || !record.shareToken) return
    let activeFlag = true
    void generateQrDataUrl(inviteUrl, 280).then((url) => {
      if (activeFlag) setQrDataUrl(url)
    })
    return () => {
      activeFlag = false
    }
  }, [open, inviteUrl, record.shareToken])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setCopied(true)
      showToast(lang === 'hi' ? 'आमंत्रण लिंक कॉपी हो गया' : 'Invite link copied', 'success')
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      showToast(
        lang === 'hi' ? 'कृपया लिंक मैनुअली कॉपी करें' : 'Please copy the link manually',
        'warning',
      )
    }
  }

  const handleRegenerate = async () => {
    setBusy(true)
    try {
      await onUpdateRecord({
        shareToken: generateShareToken(),
        shareEnabled: true,
        shareExpiresAt: computeExpiryIso(expiryChoice),
      })
      showToast(
        lang === 'hi'
          ? 'नया लिंक बना दिया गया (पुराना लिंक अब अमान्य है)'
          : 'Invite link regenerated (previous link invalidated)',
        'info',
      )
    } finally {
      setBusy(false)
    }
  }

  const handleToggleEnabled = async () => {
    setBusy(true)
    try {
      const enabling = !record.shareEnabled
      await onUpdateRecord({
        shareEnabled: enabling,
        shareExpiresAt:
          enabling && expired ? computeExpiryIso(expiryChoice) : record.shareExpiresAt,
      })
    } finally {
      setBusy(false)
    }
  }

  const handleExpiryChange = async (opt: ExpiryOption) => {
    setExpiryChoice(opt)
    setBusy(true)
    try {
      await onUpdateRecord({
        shareEnabled: true,
        shareExpiresAt: computeExpiryIso(opt),
      })
      showToast(
        lang === 'hi' ? 'लिंक समाप्ति समय अपडेट किया गया' : 'Invite expiration updated',
        'info',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={lang === 'hi' ? 'रिपेयर शॉप के साथ साझा करें' : 'Share with Repair Shop'}
      description={
        lang === 'hi'
          ? 'दुकानदार बिना ऐप इंस्टॉल किए QR स्कैन या लिंक से अपडेट जोड़ सकते हैं।'
          : 'No app needed. Share this expiring, revocable QR code or invite link.'
      }
      maxWidth="max-w-lg"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <Button
            size="sm"
            variant="ghost"
            loading={busy}
            icon={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={() => void handleRegenerate()}
          >
            {lang === 'hi' ? 'नया लिंक बनाएं' : 'Regenerate Link'}
          </Button>
          {active && (
            <Link to={`/shop/${encodeURIComponent(record.shareToken)}`} onClick={onClose}>
              <Button size="sm" variant="primary" icon={<ExternalLink className="h-3.5 w-3.5" />}>
                {lang === 'hi' ? 'Shop Portal खोलें' : 'Open Shop Portal'}
              </Button>
            </Link>
          )}
        </div>
      }
    >
      <div className="space-y-3.5">
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] px-3.5 py-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
            <ShieldCheck className="h-4 w-4 text-[var(--primary-ink)]" />
            <span className="font-mono">{record.recordCode}</span>
            <Badge tone={active ? 'emerald' : expired ? 'amber' : 'slate'}>
              {active
                ? lang === 'hi'
                  ? 'सक्रिय'
                  : 'Link Active'
                : expired
                  ? lang === 'hi'
                    ? 'समय समाप्त'
                    : 'Expired'
                  : lang === 'hi'
                    ? 'बंद'
                    : 'Revoked'}
            </Badge>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleToggleEnabled()}
            className="cursor-pointer text-xs font-bold text-[var(--primary-ink)] hover:text-[var(--primary-ink-hover)] hover:underline"
          >
            {record.shareEnabled
              ? lang === 'hi'
                ? 'लिंक बंद करें'
                : 'Revoke'
              : lang === 'hi'
                ? 'चालू करें'
                : 'Enable'}
          </button>
        </div>

        {/* Expiration selector */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-secondary)]">
            <Clock className="h-3.5 w-3.5 text-[var(--primary-ink)]" />
            <span>
              {record.shareExpiresAt
                ? `${lang === 'hi' ? 'समाप्ति:' : 'Expires:'} ${formatDateTime(record.shareExpiresAt, lang)}`
                : lang === 'hi'
                  ? 'समाप्ति सीमा सेट करें'
                  : 'No expiration set'}
            </span>
          </span>
          <select
            aria-label="Invite link expiration"
            disabled={busy}
            value={expiryChoice}
            onChange={(e) => void handleExpiryChange(e.target.value as ExpiryOption)}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface-input)] px-2 py-1 text-xs font-semibold text-[var(--text-primary)]"
          >
            <option value="24h">24 Hours</option>
            <option value="7d">7 Days</option>
            <option value="30d">30 Days</option>
            <option value="never">No Expiry</option>
          </select>
        </div>

        {/* QR Code */}
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3.5 sm:p-4">
          {active && qrDataUrl ? (
            <div className="rounded-xl bg-white p-1.5 shadow-xs">
              <img
                src={qrDataUrl}
                alt="Shop portal QR code"
                className="h-36 w-36 sm:h-40 sm:w-40"
              />
            </div>
          ) : (
            <div className="flex h-36 w-36 flex-col items-center justify-center gap-2 rounded-xl bg-[var(--surface)] text-xs text-[var(--text-muted)] sm:h-40 sm:w-40">
              <QrCode className="h-9 w-9" />
              <span>
                {expired
                  ? lang === 'hi'
                    ? 'लिंक समाप्त हो गया'
                    : 'Invite link expired'
                  : lang === 'hi'
                    ? 'लिंक बंद है'
                    : 'Invite link revoked'}
              </span>
            </div>
          )}
          <p className="mt-2 text-center text-[11px] font-medium text-[var(--text-secondary)]">
            {lang === 'hi'
              ? 'Repair Shop Portal खोलने के लिए स्कैन करें'
              : 'Scan to open the secure Repair Shop Portal'}
          </p>
        </div>

        {/* Invite URL Copy Bar */}
        <div className="flex items-center gap-2">
          <input
            type="text"
            readOnly
            value={inviteUrl}
            className="min-h-10 flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-input)] px-3 font-mono text-xs text-[var(--text-primary)]"
          />
          <Button
            size="sm"
            variant="secondary"
            disabled={!active}
            icon={
              copied ? (
                <Check className="h-4 w-4 text-[var(--success)]" />
              ) : (
                <Copy className="h-4 w-4" />
              )
            }
            onClick={() => void handleCopy()}
          >
            {copied ? (lang === 'hi' ? 'कॉपी' : 'Copied') : lang === 'hi' ? 'कॉपी' : 'Copy'}
          </Button>
        </div>

        {/* Honest local vs cloud sharing note */}
        <div className="flex items-start gap-2 rounded-xl border border-[var(--primary-soft-border)] bg-[var(--primary-soft)] px-3.5 py-2.5 text-[11px] leading-relaxed text-[var(--text-primary)]">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--primary-ink)]" />
          <span>
            {isSupabaseConfigured
              ? lang === 'hi'
                ? 'Supabase कनेक्ट है: दुकानदार किसी भी फोन से यह QR स्कैन करके लाइव अपडेट भेज सकते हैं।'
                : 'Supabase is connected: any phone scanning this QR code can view this authorized record and submit live updates.'
              : lang === 'hi'
                ? 'Local-First Mode: अभी यह लिंक इसी ब्राउज़र में परीक्षण के लिए काम करेगा। दूसरे डिवाइस से स्कैन के लिए Supabase कनेक्ट करें।'
                : 'Local-First Mode: works on this browser right now for testing the Shop Portal. Connect Supabase (.env) for cross-device QR scanning.'}
          </span>
        </div>
      </div>
    </Modal>
  )
}
