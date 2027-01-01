import { Check, Copy, ExternalLink, Info, QrCode, RefreshCw, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useToast } from '../../hooks/useToast'
import { useLanguage } from '../../i18n/LanguageContext'
import { generateShareToken } from '../../lib/lifecycle'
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

  const inviteUrl = buildShopPortalUrl(record.shareToken)

  useEffect(() => {
    if (!open || !record.shareToken) return
    let active = true
    void generateQrDataUrl(inviteUrl, 280).then((url) => {
      if (active) setQrDataUrl(url)
    })
    return () => {
      active = false
    }
  }, [open, inviteUrl, record.shareToken])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setCopied(true)
      showToast(lang === 'hi' ? 'आमंत्रण लिंक कॉपी हो गया' : 'Invite link copied', 'success')
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      showToast(lang === 'hi' ? 'कृपया लिंक मैनुअली कॉपी करें' : 'Please copy the link manually', 'warning')
    }
  }

  const handleRegenerate = async () => {
    setBusy(true)
    try {
      await onUpdateRecord({ shareToken: generateShareToken(), shareEnabled: true })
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
      await onUpdateRecord({ shareEnabled: !record.shareEnabled })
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
          ? 'दुकानदार को कोई ऐप इंस्टॉल करने की ज़रूरत नहीं। वे QR कोड स्कैन या लिंक खोलकर सीधे अपडेट कर सकते हैं।'
          : 'No app installation needed. Your repair shop can open the invite link or scan the QR code to add inspection notes, estimate, photos, and status updates.'
      }
      maxWidth="max-w-lg"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] px-3.5 py-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
            <ShieldCheck className="h-4 w-4 text-[var(--primary)]" />
            <span className="font-mono">{record.recordCode}</span>
            <Badge tone={record.shareEnabled ? 'emerald' : 'slate'}>
              {record.shareEnabled
                ? lang === 'hi'
                  ? 'सक्रिय'
                  : 'Link Active'
                : lang === 'hi'
                  ? 'बंद'
                  : 'Disabled'}
            </Badge>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleToggleEnabled()}
            className="cursor-pointer text-xs font-bold text-[var(--primary)] hover:underline"
          >
            {record.shareEnabled
              ? lang === 'hi'
                ? 'लिंक बंद करें'
                : 'Disable'
              : lang === 'hi'
                ? 'चालू करें'
                : 'Enable'}
          </button>
        </div>

        {/* QR Code on pure white backing for reliable optical scanning in Dark Mode */}
        <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)] p-5">
          {record.shareEnabled && qrDataUrl ? (
            <div className="rounded-xl bg-white p-2 shadow-xs">
              <img
                src={qrDataUrl}
                alt="Shop portal QR code"
                className="h-44 w-44"
              />
            </div>
          ) : (
            <div className="flex h-44 w-44 flex-col items-center justify-center gap-2 rounded-xl bg-[var(--surface)] text-xs text-[var(--text-muted)]">
              <QrCode className="h-10 w-10" />
              <span>{lang === 'hi' ? 'लिंक बंद है' : 'Invite link disabled'}</span>
            </div>
          )}
          <p className="mt-3 text-center text-[11px] font-medium text-[var(--text-secondary)]">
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
            disabled={!record.shareEnabled}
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
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--primary)]" />
          <span>
            {isSupabaseConfigured
              ? lang === 'hi'
                ? 'Supabase कनेक्ट है: दुकानदार किसी भी फोन से यह QR स्कैन करके लाइव अपडेट भेज सकते हैं।'
                : 'Supabase is connected: any phone scanning this QR code can view this authorized record and submit live updates.'
              : lang === 'hi'
                ? 'Local-First Mode: अभी यह लिंक इसी ब्राउज़र में डेमो/परीक्षण के लिए काम करेगा। दूसरे डिवाइस से स्कैन करने के लिए Supabase कनेक्ट करें।'
                : 'Local-First Mode: this invite link works on this same browser right now so you can test the Shop Portal end-to-end. Connect Supabase (.env) for cross-device QR scanning.'}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
          <Button
            size="sm"
            variant="ghost"
            loading={busy}
            icon={<RefreshCw className="h-3.5 w-3.5" />}
            onClick={() => void handleRegenerate()}
          >
            {lang === 'hi' ? 'नया लिंक बनाएं' : 'Regenerate Link'}
          </Button>
          {record.shareEnabled && (
            <Link to={`/shop/${encodeURIComponent(record.shareToken)}`} onClick={onClose}>
              <Button size="sm" variant="primary" icon={<ExternalLink className="h-3.5 w-3.5" />}>
                {lang === 'hi' ? 'Shop Portal खोलें' : 'Open Shop Portal'}
              </Button>
            </Link>
          )}
        </div>
      </div>
    </Modal>
  )
}
