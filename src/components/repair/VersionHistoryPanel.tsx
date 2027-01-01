import { GitBranch, History, Lock } from 'lucide-react'
import { useState } from 'react'
import { localizeOptions, REVISION_REASON_OPTIONS } from '../../constants/formPresets'
import { useLanguage } from '../../i18n/LanguageContext'
import { formatDateTime } from '../../lib/format'
import type { RepairRecord } from '../../types/repair'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { TextField } from '../ui/Input'
import { Modal } from '../ui/Modal'
import { SelectWithOther } from '../ui/SelectWithOther'

interface VersionHistoryPanelProps {
  record: RepairRecord
  onCreateNewVersion: (reason: string, actorName: string) => Promise<void>
}

export function VersionHistoryPanel({ record, onCreateNewVersion }: VersionHistoryPanelProps) {
  const { lang } = useLanguage()
  const [modalOpen, setModalOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [actorName, setActorName] = useState(record.device.ownerName || '')
  const [busy, setBusy] = useState(false)

  const handleConfirm = async () => {
    if (!reason.trim()) return
    setBusy(true)
    try {
      await onCreateNewVersion(reason.trim(), actorName.trim() || 'Customer')
      setReason('')
      setModalOpen(false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] pb-3">
        <div className="flex items-start gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-secondary)] text-[var(--primary-ink)]">
            <History className="h-4.5 w-4.5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                {lang === 'hi' ? 'संस्करण इतिहास (Version History)' : 'Version History'}
              </h2>
              <Badge tone="navy">v{record.version}</Badge>
              {record.lockedAt && (
                <Badge tone="emerald">
                  <Lock className="h-3 w-3" />
                  {lang === 'hi' ? 'हस्ताक्षरित और सुरक्षित' : 'Acknowledged & Locked'}
                </Badge>
              )}
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {lang === 'hi'
                ? 'हस्ताक्षरित रिपोर्ट कभी भी चुपचाप बदली नहीं जाती। बदलाव के लिए नया वर्ज़न बनता है।'
                : 'Acknowledged reports are never silently edited. Corrections archive the current snapshot and create a new version.'}
            </p>
          </div>
        </div>

        <Button
          size="sm"
          variant="outline"
          icon={<GitBranch className="h-3.5 w-3.5" />}
          onClick={() => setModalOpen(true)}
        >
          {lang === 'hi'
            ? `नया वर्ज़न बनाएं (v${record.version + 1})`
            : `Create New Version (v${record.version + 1})`}
        </Button>
      </div>

      {record.versions.length === 0 ? (
        <p className="text-xs text-[var(--text-muted)]">
          {lang === 'hi'
            ? `अभी केवल मूल संस्करण v${record.version} मौजूद है।`
            : `Only current version v${record.version} exists — no archived revisions yet.`}
        </p>
      ) : (
        <ul className="space-y-2.5">
          {[...record.versions].reverse().map((ver) => (
            <li
              key={ver.version}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-[var(--text-primary)]">
                  v{ver.version} ({lang === 'hi' ? 'संग्रहीत स्नैपशॉट' : 'Archived snapshot'})
                </span>
                <span className="text-[var(--text-muted)]">
                  {formatDateTime(ver.archivedAt, lang)}
                </span>
              </div>
              <p className="mt-1 text-[var(--text-secondary)]">
                <strong>{lang === 'hi' ? 'कारण' : 'Reason'}:</strong> {ver.reason} ·{' '}
                <span>{ver.actorName}</span>
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                {ver.snapshot.device.brand} {ver.snapshot.device.model} · Estimate:{' '}
                {ver.snapshot.repair.estimatedCost || '—'} · Stage: {ver.snapshot.lifecycleStage}
              </p>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          lang === 'hi'
            ? `नया संस्करण v${record.version + 1} बनाएं`
            : `Create New Version v${record.version + 1}`
        }
        description={
          lang === 'hi'
            ? `मौजूदा v${record.version} स्नैपशॉट और हस्ताक्षर इतिहास में सुरक्षित रहेंगे। नए संस्करण पर फिर से पुष्टि (signature) की आवश्यकता होगी।`
            : `Version v${record.version} and its signatures will be permanently preserved in Version History. The new version will require fresh acknowledgements.`
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
            </Button>
            <Button
              variant="primary"
              loading={busy}
              disabled={!reason.trim()}
              onClick={() => void handleConfirm()}
            >
              {lang === 'hi' ? `v${record.version + 1} बनाएं` : `Create v${record.version + 1}`}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <SelectWithOther
            id="version-reason"
            label={lang === 'hi' ? 'संशोधन का कारण' : 'Reason for new version'}
            options={localizeOptions(REVISION_REASON_OPTIONS, lang)}
            value={reason}
            onChange={setReason}
            selectPlaceholder={lang === 'hi' ? 'कारण चुनें...' : 'Select a reason...'}
            otherLabel={lang === 'hi' ? 'अन्य (खुद लिखें)' : 'Other (type manually)'}
            customLabel={lang === 'hi' ? 'कारण लिखें' : 'Specify reason'}
            customPlaceholder={
              lang === 'hi'
                ? 'जैसे: अनुमानित खर्च या अतिरिक्त खरोंच अपडेट करना'
                : 'e.g. Updated repair estimate after internal check'
            }
            required
          />
          <TextField
            label={lang === 'hi' ? 'आपका नाम' : 'Requested by'}
            value={actorName}
            onChange={(e) => setActorName(e.target.value)}
          />
        </div>
      </Modal>
    </Card>
  )
}
