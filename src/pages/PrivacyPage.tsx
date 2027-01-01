import {
  Download,
  EyeOff,
  HardDrive,
  KeyRound,
  Link2Off,
  Lock,
  MessageSquareOff,
  ShieldCheck,
  Trash2,
  WifiOff,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Modal } from '../components/ui/Modal'
import { useRecords } from '../hooks/useRecords'
import { useToast } from '../hooks/useToast'
import { useLanguage } from '../i18n/LanguageContext'
import { downloadBackupJson } from '../lib/backup'
import { getStorageEstimate } from '../lib/db'
import { formatBytes, formatDateTime } from '../lib/format'
import { isShareLinkActive } from '../lib/lifecycle'

const promiseIcons = [
  KeyRound,
  Lock,
  MessageSquareOff,
  EyeOff,
  ShieldCheck,
  HardDrive,
  WifiOff,
]

export function PrivacyPage() {
  const { lang, t } = useLanguage()
  const { showToast } = useToast()
  const { records, updateRecord, clearEverything } = useRecords()

  const [estimate, setEstimate] = useState<{ usage: number; quota: number } | null | 'loading'>(
    'loading',
  )
  const [clearOpen, setClearOpen] = useState(false)

  const loadEstimate = async () => {
    const est = await getStorageEstimate()
    setEstimate(est)
  }

  useEffect(() => {
    let mounted = true
    void getStorageEstimate().then((est) => {
      if (mounted) setEstimate(est)
    })
    return () => {
      mounted = false
    }
  }, [records.length])

  const handleExport = async () => {
    const { fileName } = await downloadBackupJson()
    showToast(`${t.records.exportSuccessToast}: ${fileName}`, 'success')
  }

  const handleClear = async () => {
    await clearEverything()
    setClearOpen(false)
    await loadEstimate()
    showToast(t.privacyPage.clearedToast, 'success')
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#111827] text-[#34D399] dark:bg-[var(--surface)]">
          <ShieldCheck className="h-7 w-7" />
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          {t.privacyPage.title}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]">
          {t.privacyPage.subtitle}
        </p>
      </div>

      <h2 className="mt-12 text-xl font-bold text-[var(--text-primary)]">
        {t.privacyPage.promisesTitle}
      </h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {t.privacyPage.promises.map((item, idx) => {
          const Icon = promiseIcons[idx % promiseIcons.length]
          return (
            <Card key={item.title} className="space-y-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-ink)]">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-[var(--text-primary)]">{item.title}</h3>
              <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{item.desc}</p>
            </Card>
          )
        })}
      </div>

      <Card className="mt-8 border-[var(--border)] bg-[#111827] text-[#F8FAFC] dark:bg-[var(--surface-secondary)]">
        <div className="flex items-start gap-3">
          <WifiOff className="mt-1 h-5 w-5 shrink-0 text-[#34D399]" />
          <div>
            <h2 className="text-lg font-bold">{t.privacyPage.noExternalTitle}</h2>
            <p className="mt-1 text-sm leading-relaxed text-gray-300">
              {t.privacyPage.noExternalBody}
            </p>
          </div>
        </div>
      </Card>

      <Card className="mt-8 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              {lang === 'hi'
                ? 'सक्रिय शॉप शेयर लिंक नियंत्रण'
                : 'Active Repair Shop Share Links'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {lang === 'hi'
                ? 'किसी भी रिकॉर्ड का शॉप आमंत्रण लिंक तुरंत बंद (Revoke) करें।'
                : 'Audit and revoke active shop invite tokens across your repair records.'}
            </p>
          </div>
          {records.some(isShareLinkActive) && (
            <Button
              size="sm"
              variant="outline"
              icon={<Link2Off className="h-3.5 w-3.5" />}
              onClick={async () => {
                for (const r of records) {
                  if (r.shareEnabled) {
                    await updateRecord({ ...r, shareEnabled: false })
                  }
                }
                showToast(
                  lang === 'hi' ? 'सभी शेयर लिंक बंद किए गए' : 'All share links revoked',
                  'info',
                )
              }}
            >
              {lang === 'hi' ? 'सभी लिंक बंद करें' : 'Revoke All Links'}
            </Button>
          )}
        </div>

        {records.filter((r) => isShareLinkActive(r)).length === 0 ? (
          <p className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] px-4 py-3 text-xs text-[var(--text-muted)]">
            {lang === 'hi' ? 'कोई सक्रिय शेयर लिंक नहीं है।' : 'No active shop share links currently enabled.'}
          </p>
        ) : (
          <ul className="space-y-2">
            {records
              .filter((r) => isShareLinkActive(r))
              .map((rec) => (
                <li
                  key={rec.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[var(--text-primary)]">
                        {rec.recordCode}
                      </span>
                      <Badge tone="emerald">Active</Badge>
                    </div>
                    <p className="mt-0.5 text-[var(--text-secondary)]">
                      {rec.device.brand} {rec.device.model} ·{' '}
                      {rec.shareExpiresAt
                        ? `Expires ${formatDateTime(rec.shareExpiresAt, lang)}`
                        : 'No expiry set'}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<Link2Off className="h-3.5 w-3.5" />}
                    onClick={async () => {
                      await updateRecord({ ...rec, shareEnabled: false })
                      showToast(`${rec.recordCode} link revoked`, 'info')
                    }}
                  >
                    {lang === 'hi' ? 'बंद करें' : 'Revoke'}
                  </Button>
                </li>
              ))}
          </ul>
        )}
      </Card>

      <Card className="mt-8 space-y-5">
        <div>
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            {t.privacyPage.localStorageTitle}
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {t.privacyPage.localStorageBody}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-4">
          <p className="text-xs font-semibold text-[var(--text-muted)] uppercase">
            {t.privacyPage.estimatedUsageLabel}
          </p>
          {estimate === 'loading' ? (
            <p className="mt-1 text-sm text-[var(--text-muted)]">{t.common.loading}</p>
          ) : estimate === null ? (
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {t.privacyPage.storageNotSupported}
            </p>
          ) : (
            <p className="mt-1 text-xl font-extrabold tabular-nums text-[var(--text-primary)]">
              {formatBytes(estimate.usage)}
              {estimate.quota > 0 && (
                <span className="ml-2 text-xs font-medium text-[var(--text-muted)]">
                  / {formatBytes(estimate.quota)}
                </span>
              )}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="secondary"
            icon={<Download className="h-4 w-4" />}
            disabled={records.length === 0}
            onClick={() => void handleExport()}
          >
            {t.privacyPage.exportBackupBtn}
          </Button>
          <Button
            variant="danger"
            icon={<Trash2 className="h-4 w-4" />}
            onClick={() => setClearOpen(true)}
          >
            {t.privacyPage.clearDataBtn}
          </Button>
        </div>
      </Card>

      <Modal
        open={clearOpen}
        title={t.privacyPage.clearModalTitle}
        description={t.privacyPage.clearModalBody}
        onClose={() => setClearOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setClearOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button variant="danger" onClick={() => void handleClear()}>
              {t.privacyPage.clearDataBtn}
            </Button>
          </>
        }
      >
        <p className="text-sm text-[var(--text-secondary)]">
          {records.length} {t.records.recordCountLabel}
        </p>
      </Modal>
    </div>
  )
}
