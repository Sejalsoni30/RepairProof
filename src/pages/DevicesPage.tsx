import {
  FilePlus2,
  Pencil,
  Plus,
  Smartphone,
  Trash2,
  User,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/EmptyState'
import { SelectField, TextAreaField, TextField } from '../components/ui/Input'
import { Modal } from '../components/ui/Modal'
import {
  ANDROID_VERSIONS,
  getBrandNames,
  getModelsForBrand,
  isPresetAndroidVersion,
  isPresetBrand,
  isPresetModelForBrand,
  OTHER_OPTION,
} from '../constants/deviceCatalog'
import { useAuth } from '../context/AuthContext'
import { useRecords } from '../hooks/useRecords'
import { useToast } from '../hooks/useToast'
import { useLanguage } from '../i18n/LanguageContext'
import { deleteDevice, getAllDevices, saveDevice } from '../lib/db'
import { generateId } from '../lib/format'
import type { SavedDeviceProfile } from '../types/repair'

const BRAND_NAMES = getBrandNames()

interface DeviceFormState {
  nickname: string
  brand: string
  model: string
  androidVersion: string
  ownerName: string
  color: string
  storageCapacity: string
  notes: string
}

const emptyForm = (defaultOwner: string): DeviceFormState => ({
  nickname: '',
  brand: '',
  model: '',
  androidVersion: '',
  ownerName: defaultOwner,
  color: '',
  storageCapacity: '',
  notes: '',
})

export function DevicesPage() {
  const { lang } = useLanguage()
  const { profile } = useAuth()
  const { records } = useRecords()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [devices, setDevices] = useState<SavedDeviceProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<SavedDeviceProfile | null>(null)
  const [form, setForm] = useState<DeviceFormState>(() => emptyForm(profile?.fullName ?? ''))
  const [brandChoice, setBrandChoice] = useState('')
  const [modelChoice, setModelChoice] = useState('')
  const [osChoice, setOsChoice] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    void getAllDevices()
      .then((list) => {
        if (!cancelled) setDevices(list)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const openCreateModal = () => {
    setEditingId(null)
    setForm(emptyForm(profile?.role === 'customer' ? profile.fullName : ''))
    setBrandChoice('')
    setModelChoice('')
    setOsChoice('')
    setModalOpen(true)
  }

  const openEditModal = (dev: SavedDeviceProfile) => {
    setEditingId(dev.id)
    setForm({
      nickname: dev.nickname,
      brand: dev.brand,
      model: dev.model,
      androidVersion: dev.androidVersion,
      ownerName: dev.ownerName,
      color: dev.color ?? '',
      storageCapacity: dev.storageCapacity ?? '',
      notes: dev.notes ?? '',
    })
    setBrandChoice(dev.brand ? (isPresetBrand(dev.brand) ? dev.brand : OTHER_OPTION) : '')
    setModelChoice(
      dev.model
        ? dev.brand && isPresetBrand(dev.brand) && isPresetModelForBrand(dev.brand, dev.model)
          ? dev.model
          : OTHER_OPTION
        : '',
    )
    setOsChoice(
      dev.androidVersion
        ? isPresetAndroidVersion(dev.androidVersion)
          ? dev.androidVersion
          : OTHER_OPTION
        : '',
    )
    setModalOpen(true)
  }

  const availableModels =
    brandChoice && brandChoice !== OTHER_OPTION ? getModelsForBrand(brandChoice) : []

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.brand.trim() || !form.model.trim() || !form.androidVersion.trim() || !form.ownerName.trim()) {
      showToast(
        lang === 'hi'
          ? 'कृपया ब्रांड, मॉडल, OS और मालिक का नाम भरें।'
          : 'Please fill Brand, Model, OS version, and Owner name.',
        'warning',
      )
      return
    }
    setSaving(true)
    try {
      const now = new Date().toISOString()
      const existing = editingId ? devices.find((d) => d.id === editingId) : undefined
      const saved = await saveDevice({
        id: editingId ?? generateId(),
        nickname: form.nickname.trim() || `${form.brand.trim()} ${form.model.trim()}`,
        brand: form.brand.trim(),
        model: form.model.trim(),
        androidVersion: form.androidVersion.trim(),
        ownerName: form.ownerName.trim(),
        color: form.color.trim(),
        storageCapacity: form.storageCapacity.trim(),
        notes: form.notes.trim(),
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      })
      setDevices((prev) => [saved, ...prev.filter((d) => d.id !== saved.id)])
      setModalOpen(false)
      showToast(
        lang === 'hi' ? 'डिवाइस प्रोफ़ाइल सहेजी गई' : 'Device profile saved',
        'success',
      )
    } finally {
      setSaving(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    await deleteDevice(deleteTarget.id)
    setDevices((prev) => prev.filter((d) => d.id !== deleteTarget.id))
    setDeleteTarget(null)
    showToast(lang === 'hi' ? 'डिवाइस प्रोफ़ाइल हटाई गई' : 'Device profile deleted', 'info')
  }

  const getRepairCount = (dev: SavedDeviceProfile) => {
    const b = dev.brand.trim().toLowerCase()
    const m = dev.model.trim().toLowerCase()
    return records.filter(
      (r) => r.device.brand.trim().toLowerCase() === b && r.device.model.trim().toLowerCase() === m,
    ).length
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            {lang === 'hi' ? 'मेरी सहेजी गई डिवाइस प्रोफ़ाइल' : 'Saved Device Profiles'}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {lang === 'hi'
              ? 'अपने परिवार या व्यवसाय के स्मार्टफोन सहेजें और एक क्लिक में नया रिपेयर रिकॉर्ड शुरू करें।'
              : 'Manage your smartphones so starting a before-repair inspection takes one click.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/dashboard">
            <Button size="md" variant="secondary">
              {lang === 'hi' ? 'डैशबोर्ड' : 'Dashboard'}
            </Button>
          </Link>
          <Button
            size="md"
            variant="primary"
            icon={<Plus className="h-4 w-4" />}
            onClick={openCreateModal}
          >
            {lang === 'hi' ? 'नया डिवाइस जोड़ें' : 'Add Device'}
          </Button>
        </div>
      </div>

      {loading ? (
        <Card className="py-12 text-center text-sm text-[var(--text-muted)]">
          {lang === 'hi' ? 'लोड हो रहा है...' : 'Loading saved devices...'}
        </Card>
      ) : devices.length === 0 ? (
        <EmptyState
          icon={<Smartphone className="h-7 w-7" />}
          title={lang === 'hi' ? 'अभी कोई डिवाइस प्रोफ़ाइल नहीं है' : 'No device profiles saved yet'}
          description={
            lang === 'hi'
              ? 'अपना फोन जोड़ें ताकि हर रिपेयर में ब्रांड, मॉडल और विवरण दोबारा न लिखना पड़े।'
              : 'Save your phone model once to reuse its specs across before/after repairs and warranty tracking.'
          }
          action={
            <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
              {lang === 'hi' ? 'पहला डिवाइस जोड़ें' : 'Add First Device'}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {devices.map((dev) => {
            const linkedCount = getRepairCount(dev)
            return (
              <Card key={dev.id} className="flex flex-col justify-between gap-4" interactive>
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-ink)]">
                        <Smartphone className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="truncate text-base font-extrabold text-[var(--text-primary)]">
                          {dev.nickname}
                        </h2>
                        <p className="truncate text-xs font-semibold text-[var(--text-secondary)]">
                          {dev.brand} {dev.model}
                        </p>
                      </div>
                    </div>
                    <Badge tone="blue">
                      {linkedCount} {linkedCount === 1 ? 'repair' : 'repairs'}
                    </Badge>
                  </div>

                  <dl className="grid grid-cols-2 gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3 text-xs">
                    <div>
                      <dt className="text-[10px] text-[var(--text-muted)] uppercase">OS</dt>
                      <dd className="font-semibold text-[var(--text-primary)]">{dev.androidVersion}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-[var(--text-muted)] uppercase">Owner</dt>
                      <dd className="flex items-center gap-1 font-semibold text-[var(--text-primary)]">
                        <User className="h-3 w-3 text-[var(--text-muted)]" />
                        <span className="truncate">{dev.ownerName}</span>
                      </dd>
                    </div>
                    {dev.storageCapacity && (
                      <div>
                        <dt className="text-[10px] text-[var(--text-muted)] uppercase">Storage</dt>
                        <dd className="font-medium text-[var(--text-secondary)]">{dev.storageCapacity}</dd>
                      </div>
                    )}
                    {dev.color && (
                      <div>
                        <dt className="text-[10px] text-[var(--text-muted)] uppercase">Colour</dt>
                        <dd className="font-medium text-[var(--text-secondary)]">{dev.color}</dd>
                      </div>
                    )}
                  </dl>

                  {dev.notes && (
                    <p className="line-clamp-2 text-xs text-[var(--text-muted)]">{dev.notes}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3">
                  <Button
                    size="sm"
                    variant="primary"
                    icon={<FilePlus2 className="h-3.5 w-3.5" />}
                    onClick={() => navigate(`/repair/new?deviceId=${encodeURIComponent(dev.id)}`)}
                    className="flex-1"
                  >
                    {lang === 'hi' ? 'रिपेयर शुरू करें' : 'Start Repair'}
                  </Button>
                  <button
                    type="button"
                    onClick={() => openEditModal(dev)}
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] transition hover:border-[var(--border-hover)] hover:text-[var(--primary-ink-hover)]"
                    aria-label="Edit device"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(dev)}
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] transition hover:bg-[var(--danger-bg)] hover:text-[var(--danger)]"
                    aria-label="Delete device"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingId
            ? lang === 'hi'
              ? 'डिवाइस प्रोफ़ाइल संपादित करें'
              : 'Edit Device Profile'
            : lang === 'hi'
              ? 'नया डिवाइस जोड़ें'
              : 'Add Device Profile'
        }
        maxWidth="max-w-xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
            </Button>
            <Button variant="primary" loading={saving} type="submit" form="device-profile-form">
              {lang === 'hi' ? 'सहेजें' : 'Save Device'}
            </Button>
          </>
        }
      >
        <form id="device-profile-form" onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label={lang === 'hi' ? 'उपनाम (जैसे: मेरा मुख्य फोन)' : 'Nickname (optional)'}
              placeholder="e.g. Amit's Work Phone"
              value={form.nickname}
              onChange={(e) => setForm((p) => ({ ...p, nickname: e.target.value }))}
            />
            <TextField
              label={lang === 'hi' ? 'मालिक का नाम' : 'Owner name'}
              placeholder="e.g. Amit Sharma"
              required
              value={form.ownerName}
              onChange={(e) => setForm((p) => ({ ...p, ownerName: e.target.value }))}
            />

            <div className="space-y-2">
              <SelectField
                label={lang === 'hi' ? 'ब्रांड' : 'Brand'}
                required
                value={brandChoice}
                onChange={(e) => {
                  const next = e.target.value
                  setBrandChoice(next)
                  if (next === OTHER_OPTION) {
                    setForm((p) => ({ ...p, brand: '', model: '' }))
                    setModelChoice(OTHER_OPTION)
                  } else {
                    setForm((p) => ({ ...p, brand: next, model: '' }))
                    setModelChoice('')
                  }
                }}
              >
                <option value="">Select brand...</option>
                {BRAND_NAMES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
                <option value={OTHER_OPTION}>Other</option>
              </SelectField>
              {brandChoice === OTHER_OPTION && (
                <TextField
                  placeholder="Enter brand name"
                  value={form.brand}
                  onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))}
                />
              )}
            </div>

            <div className="space-y-2">
              <SelectField
                label={lang === 'hi' ? 'मॉडल' : 'Model'}
                required
                value={brandChoice === OTHER_OPTION ? OTHER_OPTION : modelChoice}
                onChange={(e) => {
                  const next = e.target.value
                  setModelChoice(next)
                  if (next === OTHER_OPTION) {
                    setForm((p) => ({ ...p, model: '' }))
                  } else {
                    setForm((p) => ({ ...p, model: next }))
                  }
                }}
              >
                <option value="">Select model...</option>
                {availableModels.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
                <option value={OTHER_OPTION}>Other</option>
              </SelectField>
              {(modelChoice === OTHER_OPTION || brandChoice === OTHER_OPTION) && (
                <TextField
                  placeholder="Enter model name"
                  value={form.model}
                  onChange={(e) => setForm((p) => ({ ...p, model: e.target.value }))}
                />
              )}
            </div>

            <div className="space-y-2">
              <SelectField
                label={lang === 'hi' ? 'OS संस्करण' : 'Android / OS Version'}
                required
                value={osChoice}
                onChange={(e) => {
                  const next = e.target.value
                  setOsChoice(next)
                  if (next === OTHER_OPTION) {
                    setForm((p) => ({ ...p, androidVersion: '' }))
                  } else {
                    setForm((p) => ({ ...p, androidVersion: next }))
                  }
                }}
              >
                <option value="">Select OS version...</option>
                {ANDROID_VERSIONS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
                <option value={OTHER_OPTION}>Other</option>
              </SelectField>
              {osChoice === OTHER_OPTION && (
                <TextField
                  placeholder="Enter OS version"
                  value={form.androidVersion}
                  onChange={(e) => setForm((p) => ({ ...p, androidVersion: e.target.value }))}
                />
              )}
            </div>

            <TextField
              label={lang === 'hi' ? 'स्टोरेज (वैकल्पिक)' : 'Storage capacity (optional)'}
              placeholder="e.g. 8GB / 128GB"
              value={form.storageCapacity}
              onChange={(e) => setForm((p) => ({ ...p, storageCapacity: e.target.value }))}
            />

            <div className="sm:col-span-2">
              <TextField
                label={lang === 'hi' ? 'रंग (वैकल्पिक)' : 'Device colour (optional)'}
                placeholder="e.g. Titanium Black"
                value={form.color}
                onChange={(e) => setForm((p) => ({ ...p, color: e.target.value }))}
              />
            </div>

            <div className="sm:col-span-2">
              <TextAreaField
                label={lang === 'hi' ? 'नोट्स (वैकल्पिक)' : 'Notes (optional)'}
                placeholder="e.g. Under brand warranty until Nov 2027"
                rows={2}
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              />
            </div>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={lang === 'hi' ? 'डिवाइस प्रोफ़ाइल हटाएं?' : 'Delete Device Profile?'}
        description={
          lang === 'hi'
            ? 'यह केवल सहेजी गई डिवाइस प्रोफ़ाइल को हटाएगा; आपके पुराने रिपेयर रिकॉर्ड सुरक्षित रहेंगे।'
            : 'This removes the saved device shortcut only. Existing repair records will remain intact.'
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
            </Button>
            <Button variant="danger" onClick={() => void handleConfirmDelete()}>
              {lang === 'hi' ? 'हटाएं' : 'Delete'}
            </Button>
          </>
        }
      >
        {deleteTarget && (
          <p className="text-sm font-bold text-[var(--text-primary)]">
            {deleteTarget.nickname} ({deleteTarget.brand} {deleteTarget.model})
          </p>
        )}
      </Modal>
    </div>
  )
}
