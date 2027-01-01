import { CheckCircle2, Info, Lock, ShieldCheck, Store } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CheckStatusBadge } from '../components/records/StatusBadge'
import { EvidenceManager } from '../components/repair/EvidenceManager'
import { EstimateBuilder } from '../components/repair/EstimateBuilder'
import { RepairTimeline } from '../components/repair/RepairTimeline'
import { ReplacementPartsPanel } from '../components/repair/ReplacementPartsPanel'
import { SignaturePad } from '../components/repair/SignaturePad'
import { WarrantyPanel } from '../components/repair/WarrantyPanel'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { TextAreaField, TextField } from '../components/ui/Input'
import { SelectWithOther } from '../components/ui/SelectWithOther'
import { localizeOptions, PROPOSED_REPAIR_OPTIONS } from '../constants/formPresets'
import { HARDWARE_TESTS } from '../constants/hardwareTests'
import { useToast } from '../hooks/useToast'
import { useLanguage } from '../i18n/LanguageContext'
import {
  fetchRepairByInviteToken,
  submitShopPortalUpdate,
  type DataBackendMode,
} from '../lib/dataService'
import { formatDateTime } from '../lib/format'
import { isShareLinkActive } from '../lib/lifecycle'
import type { DamageAttachment, LifecycleStage, RepairDetails, RepairRecord, ReplacementPartEntry, WarrantyInfo } from '../types/repair'

const SHOP_ALLOWED_STAGES: readonly LifecycleStage[] = [
  'shop_confirmed',
  'in_progress',
  'ready_for_pickup',
  'after_completed',
]

export function ShopPortalPage() {
  const { token } = useParams<{ token: string }>()
  const { lang } = useLanguage()
  const { showToast } = useToast()

  const [record, setRecord] = useState<RepairRecord | null>(null)
  const [attachments, setAttachments] = useState<DamageAttachment[]>([])
  const [source, setSource] = useState<DataBackendMode>('local')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState<RepairDetails>({
    shopName: '',
    technicianName: '',
    shopPhone: '',
    shopEmail: '',
    shopAddress: '',
    reportedIssue: '',
    proposedRepair: '',
    estimatedCost: '',
    expectedCompletionDate: '',
    initialInspectionNotes: '',
    shopDamageObservations: '',
    customerApprovedWork: '',
    additionalNotes: '',
  })

  const [shopSigDataUrl, setShopSigDataUrl] = useState('')
  const [shopAckConfirmed, setShopAckConfirmed] = useState(false)

  useEffect(() => {
    if (!token) return
    let mounted = true
    void fetchRepairByInviteToken(token)
      .then((res) => {
        if (!mounted) return
        setSource(res.source)
        setRecord(res.record)
        setAttachments(res.attachments)
        if (res.record) {
          setForm({
            ...res.record.repair,
            shopPhone: res.record.repair.shopPhone ?? '',
            shopEmail: res.record.repair.shopEmail ?? '',
            shopAddress: res.record.repair.shopAddress ?? '',
            estimateItems: res.record.repair.estimateItems ?? [],
            estimateApproval: res.record.repair.estimateApproval ?? { status: 'pending' },
            expectedCompletionDate: res.record.repair.expectedCompletionDate ?? '',
            initialInspectionNotes: res.record.repair.initialInspectionNotes ?? '',
            shopDamageObservations: res.record.repair.shopDamageObservations ?? '',
          })
          setShopSigDataUrl(res.record.signatures.shop?.dataUrl ?? '')
          setShopAckConfirmed(Boolean(res.record.signatures.shop?.confirmed))
        }
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [token])

  const handleSaveShopDetails = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !record) return
    if (!form.shopName.trim()) {
      showToast(
        lang === 'hi' ? 'कृपया शॉप का नाम दर्ज करें।' : 'Please enter the shop name.',
        'error',
      )
      return
    }
    setSaving(true)
    try {
      const nextStage: LifecycleStage =
        record.lifecycleStage === 'repair_created' ||
        record.lifecycleStage === 'before_completed'
          ? 'shop_confirmed'
          : record.lifecycleStage

      const res = await submitShopPortalUpdate(token, {
        repair: form,
        nextStage: nextStage !== record.lifecycleStage ? nextStage : undefined,
        stageNote:
          nextStage === 'shop_confirmed' && nextStage !== record.lifecycleStage
            ? `Shop confirmed inspection & estimate${form.estimatedCost ? ` (INR ${form.estimatedCost})` : ''}`
            : 'Shop updated repair details',
        actorName: form.technicianName.trim() || form.shopName.trim(),
        shopSignature:
          shopSigDataUrl && shopAckConfirmed
            ? {
                name: form.technicianName.trim() || form.shopName.trim(),
                dataUrl: shopSigDataUrl,
                confirmed: true,
                signedAt: new Date().toISOString(),
              }
            : null,
      })

      if (res.success && res.updatedRecord) {
        setRecord(res.updatedRecord)
        showToast(
          lang === 'hi' ? 'शॉप अपडेट सुरक्षित रूप से सहेजा गया!' : 'Shop portal update saved!',
          'success',
        )
      } else {
        showToast(
          lang === 'hi'
            ? 'अपडेट सहेजा नहीं जा सका।'
            : 'Could not save update. Link may be disabled.',
          'error',
        )
      }
    } finally {
      setSaving(false)
    }
  }

  const handleStageUpdate = async (stage: LifecycleStage, note: string) => {
    if (!token || !record) return
    const res = await submitShopPortalUpdate(token, {
      repair: form,
      nextStage: stage,
      stageNote: note || `Stage updated to ${stage}`,
      actorName: form.technicianName.trim() || form.shopName.trim() || 'Repair Shop',
    })
    if (res.success && res.updatedRecord) {
      setRecord(res.updatedRecord)
      showToast(lang === 'hi' ? 'टाइमलाइन अपडेट हुई' : 'Repair timeline updated', 'success')
    }
  }

  const handleSaveParts = async (nextParts: ReplacementPartEntry[], addedSummary?: string) => {
    if (!token || !record) return
    const res = await submitShopPortalUpdate(token, {
      repair: form,
      nextStage: record.lifecycleStage,
      stageNote: addedSummary || 'Replacement parts inventory updated',
      actorName: form.technicianName.trim() || form.shopName.trim() || 'Repair Shop',
      replacementParts: nextParts,
    })
    if (res.success && res.updatedRecord) {
      setRecord(res.updatedRecord)
      showToast(
        lang === 'hi' ? 'पार्ट विवरण अपडेट हुआ' : 'Replacement parts log updated',
        'success',
      )
    } else {
      showToast(
        lang === 'hi' ? 'पार्ट सहेजे नहीं जा सके।' : 'Could not save replacement parts.',
        'error',
      )
    }
  }

  const handleSaveWarranty = async (nextWarranty: WarrantyInfo) => {
    if (!token || !record) return
    const res = await submitShopPortalUpdate(token, {
      repair: form,
      nextStage: record.lifecycleStage,
      stageNote: nextWarranty.enabled
        ? `Shop recorded ${nextWarranty.durationDays}-day service warranty`
        : 'Warranty disabled by shop',
      actorName: form.technicianName.trim() || form.shopName.trim() || 'Repair Shop',
      warranty: nextWarranty,
    })
    if (res.success && res.updatedRecord) {
      setRecord(res.updatedRecord)
      showToast(lang === 'hi' ? 'वारंटी सहेजी गई' : 'Warranty information saved', 'success')
    } else {
      showToast(
        lang === 'hi' ? 'वारंटी सहेजी नहीं जा सकी।' : 'Could not save warranty.',
        'error',
      )
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <Card className="py-12 text-center text-sm text-(--text-muted)">
          {lang === 'hi' ? 'शॉप पोर्टल लोड हो रहा है...' : 'Loading Repair Shop Portal...'}
        </Card>
      </div>
    )
  }

  if (!record) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20">
        <EmptyState
          icon={<Lock className="h-7 w-7" />}
          title={lang === 'hi' ? 'आमंत्रण लिंक अमान्य या बंद है' : 'Invite link invalid or disabled'}
          description={
            lang === 'hi'
              ? 'ग्राहक ने इस लिंक को बंद या बदल दिया हो सकता है, या यह रिकॉर्ड किसी अन्य ब्राउज़र में Local-First Mode में सहेजा गया है।'
              : 'The customer may have disabled or regenerated this link — or in Local-First Mode, this record lives only in the browser where it was created.'
          }
          action={
            <Link to="/dashboard">
              <Button variant="primary">
                {lang === 'hi' ? 'डैशबोर्ड पर जाएं' : 'Go to Dashboard'}
              </Button>
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
      <Card className="mb-6 border-(--border-strong) bg-charcoal text-soft-white dark:bg-(--surface-secondary)">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#34D399]">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold tracking-wider text-[#34D399] uppercase">
                  {lang === 'hi'
                    ? 'Repair Shop Portal (बिना ऐप)'
                    : 'Repair Shop Portal • No App Required'}
                </span>
                <Badge tone="cyan">{record.recordCode}</Badge>
                <Badge tone="navy">v{record.version}</Badge>
              </div>
              <h1 className="mt-1 text-xl font-extrabold sm:text-2xl">
                {record.device.brand} {record.device.model} — {record.device.ownerName}
              </h1>
              <p className="mt-1 text-xs text-gray-300">
                {lang === 'hi'
                  ? 'ग्राहक की प्रारंभिक जांच देखें, अनुमान व निरीक्षण नोट्स जोड़ें, और लाइव स्थिति अपडेट करें।'
                  : 'Review the customer’s before-repair condition, enter your inspection notes & estimate, upload evidence, and post live status updates.'}
                {record.shareExpiresAt && isShareLinkActive(record) && (
                  <span className="ml-2 inline-block font-semibold text-[#34D399]">
                    · {lang === 'hi' ? 'समाप्ति:' : 'Expires:'}{' '}
                    {formatDateTime(record.shareExpiresAt, lang)}
                  </span>
                )}
              </p>
            </div>
          </div>
          <Badge tone={source === 'local' ? 'slate' : 'emerald'}>
            {source === 'firebase'
              ? 'Firestore Cloud Sync'
              : source === 'supabase'
                ? 'Supabase Cloud Sync'
                : 'Local-First Demo'}
          </Badge>
        </div>
      </Card>

      <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-(--primary-soft-border) bg-(--primary-soft) px-4 py-3 text-xs leading-relaxed text-(--text-primary)">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-(--primary-ink)" />
        <span>
          {lang === 'hi'
            ? 'यह पोर्टल केवल इस एक रिकॉर्ड तक सीमित है। ग्राहक की निजी जानकारी या अन्य रिकॉर्ड यहां उपलब्ध नहीं हैं।'
            : 'Access is strictly scoped to this single repair record via its secure invite token. No passwords, OTPs, or other customer records are exposed.'}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <form onSubmit={handleSaveShopDetails}>
            <Card className="space-y-5">
              <div className="flex items-center gap-2 border-b border-(--border) pb-3">
                <ShieldCheck className="h-5 w-5 text-(--primary-ink)" />
                <h2 className="text-lg font-bold text-(--text-primary)">
                  {lang === 'hi'
                    ? 'शॉप विवरण, निरीक्षण और अनुमान'
                    : 'Shop Details, Inspection & Estimate'}
                </h2>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  label={lang === 'hi' ? 'शॉप का नाम' : 'Shop name'}
                  required
                  value={form.shopName}
                  onChange={(e) => setForm((p) => ({ ...p, shopName: e.target.value }))}
                />
                <TextField
                  label={lang === 'hi' ? 'तकनीशियन का नाम' : 'Technician name'}
                  value={form.technicianName}
                  onChange={(e) => setForm((p) => ({ ...p, technicianName: e.target.value }))}
                />
                <TextField
                  label={lang === 'hi' ? 'संपर्क नंबर' : 'Phone number'}
                  placeholder="+91 98XXXXXXXX"
                  value={form.shopPhone ?? ''}
                  onChange={(e) => setForm((p) => ({ ...p, shopPhone: e.target.value }))}
                />
                <TextField
                  label={lang === 'hi' ? 'ईमेल (वैकल्पिक)' : 'Email (optional)'}
                  type="email"
                  value={form.shopEmail ?? ''}
                  onChange={(e) => setForm((p) => ({ ...p, shopEmail: e.target.value }))}
                />
                <div className="sm:col-span-2">
                  <TextField
                    label={lang === 'hi' ? 'दुकान का पता' : 'Shop address'}
                    value={form.shopAddress ?? ''}
                    onChange={(e) => setForm((p) => ({ ...p, shopAddress: e.target.value }))}
                  />
                </div>
                <TextField
                  label={lang === 'hi' ? 'अनुमानित खर्च (₹)' : 'Repair estimate (INR ₹)'}
                  inputMode="decimal"
                  value={form.estimatedCost}
                  onChange={(e) => setForm((p) => ({ ...p, estimatedCost: e.target.value }))}
                />
                <TextField
                  label={lang === 'hi' ? 'अनुमानित पूरा होने की तिथि' : 'Expected completion date'}
                  type="date"
                  value={form.expectedCompletionDate ?? ''}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, expectedCompletionDate: e.target.value }))
                  }
                />
                <div className="sm:col-span-2">
                  <SelectWithOther
                    id="shop-proposed-repair"
                    label={lang === 'hi' ? 'रिपेयर विवरण' : 'Repair description'}
                    options={localizeOptions(PROPOSED_REPAIR_OPTIONS, lang)}
                    value={form.proposedRepair}
                    onChange={(v) => setForm((p) => ({ ...p, proposedRepair: v }))}
                    selectPlaceholder={lang === 'hi' ? 'चुनें...' : 'Select repair description...'}
                    otherLabel={lang === 'hi' ? 'अन्य (खुद लिखें)' : 'Other (type manually)'}
                    customLabel={lang === 'hi' ? 'विवरण लिखें' : 'Specify repair description'}
                    customPlaceholder="Describe the repair work..."
                  />
                </div>
                <div className="sm:col-span-2">
                  <TextAreaField
                    label={lang === 'hi' ? 'प्रारंभिक निरीक्षण नोट्स' : 'Initial inspection notes'}
                    rows={2}
                    value={form.initialInspectionNotes ?? ''}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, initialInspectionNotes: e.target.value }))
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <TextAreaField
                    label={
                      lang === 'hi'
                        ? 'मौजूदा नुकसान अवलोकन'
                        : 'Existing damage observations'
                    }
                    rows={2}
                    value={form.shopDamageObservations ?? ''}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, shopDamageObservations: e.target.value }))
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <EstimateBuilder
                    items={form.estimateItems ?? []}
                    onChange={(nextItems, computedTotal) =>
                      setForm((p) => ({
                        ...p,
                        estimateItems: nextItems,
                        estimatedCost:
                          nextItems.length > 0 ? String(computedTotal) : p.estimatedCost,
                        estimateApproval: { status: 'pending' },
                      }))
                    }
                  />
                </div>
              </div>

              <div className="space-y-3 border-t border-(--border) pt-4">
                <SignaturePad
                  label={
                    lang === 'hi'
                      ? 'रिपेयर शॉप पुष्टि हस्ताक्षर (वैकल्पिक)'
                      : 'Repair Shop Acknowledgement Signature'
                  }
                  strokeColor="#059669"
                  value={shopSigDataUrl}
                  onChange={setShopSigDataUrl}
                />
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-(--border) bg-(--surface-secondary) p-3 text-xs text-(--text-secondary)">
                  <input
                    type="checkbox"
                    checked={shopAckConfirmed}
                    onChange={(e) => setShopAckConfirmed(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-(--primary)"
                  />
                  <span>
                    {lang === 'hi'
                      ? 'मैं पुष्टि करता/करती हूँ कि शॉप ने ग्राहक के साझा पहले-रिपेयर रिकॉर्ड को देखा है और ऊपर दर्ज विवरण सही हैं।'
                      : 'I acknowledge reviewing the customer’s shared before-repair record and confirm the inspection notes and estimate above.'}
                  </span>
                </label>
              </div>

              <div className="flex justify-end border-t border-(--border) pt-4">
                <Button
                  type="submit"
                  size="lg"
                  variant="primary"
                  loading={saving}
                  icon={<CheckCircle2 className="h-4 w-4" />}
                >
                  {lang === 'hi'
                    ? 'शॉप निरीक्षण और पुष्टि सहेजें'
                    : 'Save Shop Inspection & Acknowledgement'}
                </Button>
              </div>
            </Card>
          </form>

          <ReplacementPartsPanel
            parts={record.replacementParts ?? []}
            defaultInstaller={form.technicianName || form.shopName || 'Repair Shop'}
            onSaveParts={handleSaveParts}
          />

          <WarrantyPanel
            warranty={record.warranty}
            defaultProvider={form.shopName || 'Repair Shop'}
            onSaveWarranty={handleSaveWarranty}
          />

          <Card className="space-y-4">
            <h2 className="text-base font-bold text-(--text-primary)">
              {lang === 'hi' ? 'शॉप साक्ष्य फोटो अपलोड' : 'Evidence Photo Uploads'}
            </h2>
            <EvidenceManager
              recordId={record.id}
              phase="before"
              uploadedBy="shop"
              items={attachments}
              onChange={setAttachments}
            />
            <div className="border-t border-(--border) pt-4">
              <EvidenceManager
                recordId={record.id}
                phase="after"
                uploadedBy="shop"
                items={attachments}
                onChange={setAttachments}
              />
            </div>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <RepairTimeline
            currentStage={record.lifecycleStage}
            history={record.statusHistory}
            canUpdate
            actorRole="shop"
            allowedStages={SHOP_ALLOWED_STAGES}
            onUpdateStage={handleStageUpdate}
          />

          <Card className="space-y-3">
            <h2 className="text-base font-bold text-(--text-primary)">
              {lang === 'hi'
                ? 'ग्राहक द्वारा दर्ज पहले की स्थिति'
                : 'Customer Before-Repair Condition'}
            </h2>
            <ul className="divide-y divide-(--border) text-xs">
              {HARDWARE_TESTS.map((test) => {
                const entry = record.beforeHardware[test.id]
                return (
                  <li key={test.id} className="flex items-center justify-between gap-2 py-2">
                    <span className="font-semibold text-(--text-primary)">
                      {lang === 'hi' ? test.hi.label : test.en.label}
                    </span>
                    <CheckStatusBadge status={entry?.status ?? null} />
                  </li>
                )
              })}
            </ul>
            <div className="pt-2">
              <Link
                to={`/repair/${record.id}`}
                className="text-xs font-bold text-(--primary-ink) hover:text-(--primary-ink-hover) hover:underline"
              >
                {lang === 'hi' ? 'पूर्ण रिकॉर्ड और PDF देखें →' : 'Open Full Record & PDF →'}
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
