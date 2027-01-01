import { Lock, Save } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { DamageDocumentationStep } from '../components/repair/DamageDocumentationStep'
import { DeviceInfoStep } from '../components/repair/DeviceInfoStep'
import { HardwareChecklistStep } from '../components/repair/HardwareChecklistStep'
import { RepairDetailsStep } from '../components/repair/RepairDetailsStep'
import { ReviewStep } from '../components/repair/ReviewStep'
import { SoftwareSnapshotStep } from '../components/repair/SoftwareSnapshotStep'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { ProgressStepper } from '../components/ui/ProgressStepper'
import { useToast } from '../hooks/useToast'
import { useLanguage } from '../i18n/LanguageContext'
import { getAttachmentsByRecord, getRecordById, saveRecord } from '../lib/db'
import { isRecordLocked } from '../lib/lifecycle'
import type {
  DamageAttachment,
  DeviceInfo,
  ExistingDamage,
  HardwareChecklistMap,
  RepairDetails,
  RepairRecord,
  SoftwareSnapshot,
} from '../types/repair'

export function BeforeRepairWizardPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { t } = useLanguage()
  const { showToast } = useToast()

  const [record, setRecord] = useState<RepairRecord | null>(null)
  const [attachments, setAttachments] = useState<DamageAttachment[]>([])
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(true)
  const [saveLabel, setSaveLabel] = useState<'idle' | 'saving' | 'saved'>('idle')

  useEffect(() => {
    if (!id) return
    let mounted = true
    void Promise.all([getRecordById(id), getAttachmentsByRecord(id)])
      .then(([rec, atts]) => {
        if (!mounted) return
        if (rec) {
          setRecord(rec)
          setStep(Math.min(6, Math.max(1, rec.lastStep || 1)))
        }
        setAttachments(atts)
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [id])

  const persistPatch = useCallback(
    async (patch: Partial<RepairRecord>, nextStep?: number) => {
      if (!record) return
      setSaveLabel('saving')
      const updated: RepairRecord = {
        ...record,
        ...patch,
        lastStep: nextStep ?? step,
      }
      const saved = await saveRecord(updated)
      setRecord(saved)
      setSaveLabel('saved')
      if (nextStep) {
        setStep(nextStep)
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    },
    [record, step],
  )

  const handleHardwareChange = useCallback(
    (nextMap: HardwareChecklistMap) => {
      if (!record) return
      const updated: RepairRecord = { ...record, beforeHardware: nextMap, lastStep: 2 }
      setRecord(updated)
      setSaveLabel('saving')
      void saveRecord(updated).then((saved) => {
        setRecord(saved)
        setSaveLabel('saved')
      })
    },
    [record],
  )

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <Card className="py-12 text-center text-sm text-[var(--text-muted)]">
          {t.common.loading}
        </Card>
      </div>
    )
  }

  if (!record) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={<Save className="h-6 w-6" />}
          title={t.detail.notFoundTitle}
          description={t.detail.notFoundDesc}
          action={
            <Button onClick={() => navigate('/records')} variant="primary">
              {t.detail.backToRecords}
            </Button>
          }
        />
      </div>
    )
  }

  if (isRecordLocked(record)) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={<Lock className="h-6 w-6" />}
          title={`Record ${record.recordCode} (v${record.version}) is acknowledged & locked`}
          description="Acknowledged reports are never silently modified. Open the record detail page to view Version History and create a new version if corrections are needed."
          action={
            <Link to={`/repair/${record.id}`}>
              <Button variant="primary">Open Record Detail</Button>
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              {t.wizard.beforeTitle}
            </h1>
            <Badge tone="navy">{record.recordCode}</Badge>
          </div>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.wizard.beforeSubtitle}</p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)]">
          <Save className="h-3.5 w-3.5 text-[var(--primary-ink)]" />
          {saveLabel === 'saving'
            ? t.common.saving
            : saveLabel === 'saved'
              ? t.common.saved
              : t.status.draft}
        </span>
      </div>

      {/* Stepper */}
      <Card className="mb-6 px-4 py-4 sm:px-6">
        <ProgressStepper
          steps={t.wizard.stepLabels}
          currentStep={step}
          onStepClick={(num) => {
            setStep(num)
            void persistPatch({ lastStep: num })
          }}
        />
      </Card>

      {/* Active Step Body */}
      {step === 1 && (
        <DeviceInfoStep
          initialValues={record.device}
          onSaveAndNext={async (device: DeviceInfo) => {
            await persistPatch(
              {
                device,
                software: {
                  ...record.software,
                  androidVersion: record.software.androidVersion || device.androidVersion,
                },
              },
              2,
            )
            showToast(t.wizard.draftSavedToast, 'info')
          }}
        />
      )}

      {step === 2 && (
        <HardwareChecklistStep
          mode="before"
          values={record.beforeHardware}
          onChange={handleHardwareChange}
          onBack={() => setStep(1)}
          onFinish={() => {
            void persistPatch({}, 3)
            showToast(t.wizard.draftSavedToast, 'info')
          }}
        />
      )}

      {step === 3 && (
        <SoftwareSnapshotStep
          initialValues={record.software}
          fallbackAndroidVersion={record.device.androidVersion}
          onBack={() => setStep(2)}
          onSaveAndNext={async (software: SoftwareSnapshot) => {
            await persistPatch({ software }, 4)
            showToast(t.wizard.draftSavedToast, 'info')
          }}
        />
      )}

      {step === 4 && (
        <DamageDocumentationStep
          recordId={record.id}
          initialValues={record.damage}
          attachments={attachments}
          onAttachmentsChange={setAttachments}
          onBack={() => setStep(3)}
          onSaveAndNext={async (damage: ExistingDamage) => {
            await persistPatch({ damage }, 5)
            showToast(t.wizard.draftSavedToast, 'info')
          }}
        />
      )}

      {step === 5 && (
        <RepairDetailsStep
          initialValues={record.repair}
          onBack={() => setStep(4)}
          onSaveAndNext={async (repair: RepairDetails) => {
            await persistPatch({ repair }, 6)
            showToast(t.wizard.draftSavedToast, 'info')
          }}
        />
      )}

      {step === 6 && (
        <ReviewStep
          record={record}
          attachments={attachments}
          onEditStep={(num) => setStep(num)}
          onBack={() => setStep(5)}
          onProceedToSign={() => navigate(`/repair/${record.id}/sign`)}
        />
      )}
    </div>
  )
}
