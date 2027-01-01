import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, Shield, Smartphone } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import {
  ANDROID_VERSIONS,
  getBrandNames,
  getModelsForBrand,
  isPresetAndroidVersion,
  isPresetBrand,
  isPresetModelForBrand,
  OTHER_OPTION,
} from '../../constants/deviceCatalog'
import { useLanguage } from '../../i18n/LanguageContext'
import { getAllDevices } from '../../lib/db'
import { deviceInfoSchema } from '../../schemas/repairSchemas'
import type { DeviceInfo, SavedDeviceProfile } from '../../types/repair'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { SelectField, TextField } from '../ui/Input'

interface DeviceInfoStepProps {
  initialValues: DeviceInfo
  onSaveAndNext: (values: DeviceInfo) => Promise<void>
}

const BRAND_NAMES = getBrandNames()

function getInitialBrandChoice(brand: string): string {
  if (!brand) return ''
  return isPresetBrand(brand) ? brand : OTHER_OPTION
}

function getInitialModelChoice(brand: string, model: string): string {
  if (!model) return ''
  if (!brand || !isPresetBrand(brand)) return OTHER_OPTION
  return isPresetModelForBrand(brand, model) ? model : OTHER_OPTION
}

function getInitialAndroidChoice(version: string): string {
  if (!version) return ''
  return isPresetAndroidVersion(version) ? version : OTHER_OPTION
}

export function DeviceInfoStep({ initialValues, onSaveAndNext }: DeviceInfoStepProps) {
  const { lang, t } = useLanguage()
  const [savedDevices, setSavedDevices] = useState<SavedDeviceProfile[]>([])

  useEffect(() => {
    let cancelled = false
    void getAllDevices().then((list) => {
      if (!cancelled) setSavedDevices(list)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<DeviceInfo>({
    resolver: zodResolver(deviceInfoSchema),
    defaultValues: initialValues,
  })

  const [brandChoice, setBrandChoice] = useState<string>(() =>
    getInitialBrandChoice(initialValues.brand),
  )
  const [modelChoice, setModelChoice] = useState<string>(() =>
    getInitialModelChoice(initialValues.brand, initialValues.model),
  )
  const [androidChoice, setAndroidChoice] = useState<string>(() =>
    getInitialAndroidChoice(initialValues.androidVersion),
  )

  const imeiEnabled = useWatch({ control, name: 'imeiEnabled' })
  const brandValue = useWatch({ control, name: 'brand' })
  const modelValue = useWatch({ control, name: 'model' })
  const androidValue = useWatch({ control, name: 'androidVersion' })

  const availableModels =
    brandChoice && brandChoice !== OTHER_OPTION ? getModelsForBrand(brandChoice) : []

  const getError = (key?: string): string | undefined => {
    if (!key) return undefined
    const map = t.validation as Record<string, string>
    return map[key] || key
  }

  const handleBrandSelect = (next: string) => {
    setBrandChoice(next)
    if (next === OTHER_OPTION) {
      setValue('brand', '', { shouldValidate: false })
      setModelChoice(OTHER_OPTION)
      setValue('model', '', { shouldValidate: false })
    } else {
      setValue('brand', next, { shouldValidate: true })
      setModelChoice('')
      setValue('model', '', { shouldValidate: false })
    }
  }

  const handleModelSelect = (next: string) => {
    setModelChoice(next)
    if (next === OTHER_OPTION) {
      setValue('model', '', { shouldValidate: false })
    } else {
      setValue('model', next, { shouldValidate: true })
    }
  }

  const handleAndroidSelect = (next: string) => {
    setAndroidChoice(next)
    if (next === OTHER_OPTION) {
      setValue('androidVersion', '', { shouldValidate: false })
    } else {
      setValue('androidVersion', next, { shouldValidate: true })
    }
  }

  const onSubmit = async (data: DeviceInfo) => {
    await onSaveAndNext({
      ...data,
      imei: data.imeiEnabled ? data.imei.trim() : '',
    })
  }

  const handleQuickFillDevice = (deviceId: string) => {
    const picked = savedDevices.find((d) => d.id === deviceId)
    if (!picked) return
    setBrandChoice(getInitialBrandChoice(picked.brand))
    setModelChoice(getInitialModelChoice(picked.brand, picked.model))
    setAndroidChoice(getInitialAndroidChoice(picked.androidVersion))
    setValue('brand', picked.brand, { shouldValidate: true })
    setValue('model', picked.model, { shouldValidate: true })
    setValue('androidVersion', picked.androidVersion, { shouldValidate: true })
    setValue('ownerName', picked.ownerName, { shouldValidate: true })
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <Card className="space-y-6">
        <div className="flex items-start gap-3 border-b border-[var(--border)] pb-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-ink)]">
            <Smartphone className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)] sm:text-xl">
              {t.wizard.device.title}
            </h2>
            <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
              {t.wizard.device.subtitle}
            </p>
          </div>
        </div>

        {savedDevices.length > 0 && (
          <div className="rounded-xl border border-[var(--primary-soft-border)] bg-[var(--primary-soft)] p-3.5">
            <SelectField
              id="quick-fill-device"
              label={
                lang === 'hi'
                  ? 'सहेजे गए डिवाइस से विवरण भरें (वैकल्पिक)'
                  : 'Quick-fill from Saved Device Profile (optional)'
              }
              defaultValue=""
              onChange={(e) => handleQuickFillDevice(e.target.value)}
            >
              <option value="">
                {lang === 'hi' ? 'सहेजा गया फोन चुनें...' : 'Choose a saved smartphone...'}
              </option>
              {savedDevices.map((dev) => (
                <option key={dev.id} value={dev.id}>
                  {dev.nickname} ({dev.brand} {dev.model} — {dev.ownerName})
                </option>
              ))}
            </SelectField>
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2.5">
            <SelectField
              id="device-brand-select"
              label={t.wizard.device.brand}
              required
              value={brandChoice}
              onChange={(e) => handleBrandSelect(e.target.value)}
              error={brandChoice !== OTHER_OPTION ? getError(errors.brand?.message) : undefined}
            >
              <option value="">{t.wizard.device.brandSelectPlaceholder}</option>
              {BRAND_NAMES.map((brand) => (
                <option key={brand} value={brand}>
                  {brand}
                </option>
              ))}
              <option value={OTHER_OPTION}>{t.wizard.device.otherOption}</option>
            </SelectField>

            {brandChoice === OTHER_OPTION && (
              <TextField
                id="device-brand-custom"
                label={t.wizard.device.customBrandLabel}
                placeholder={t.wizard.device.brandPlaceholder}
                required
                value={brandValue}
                onChange={(e) =>
                  setValue('brand', e.target.value, { shouldValidate: true, shouldDirty: true })
                }
                error={getError(errors.brand?.message)}
              />
            )}
          </div>

          <div className="space-y-2.5">
            {brandChoice === OTHER_OPTION ? (
              <TextField
                id="device-model-custom-direct"
                label={t.wizard.device.model}
                placeholder={t.wizard.device.modelPlaceholder}
                required
                value={modelValue}
                onChange={(e) =>
                  setValue('model', e.target.value, { shouldValidate: true, shouldDirty: true })
                }
                error={getError(errors.model?.message)}
              />
            ) : (
              <>
                <SelectField
                  id="device-model-select"
                  label={t.wizard.device.model}
                  required
                  disabled={!brandChoice}
                  value={modelChoice}
                  onChange={(e) => handleModelSelect(e.target.value)}
                  error={
                    modelChoice !== OTHER_OPTION ? getError(errors.model?.message) : undefined
                  }
                >
                  <option value="">
                    {brandChoice
                      ? t.wizard.device.modelSelectPlaceholder
                      : t.wizard.device.modelSelectBrandFirst}
                  </option>
                  {availableModels.map((model) => (
                    <option key={model} value={model}>
                      {model}
                    </option>
                  ))}
                  {brandChoice && (
                    <option value={OTHER_OPTION}>{t.wizard.device.otherOption}</option>
                  )}
                </SelectField>

                {modelChoice === OTHER_OPTION && (
                  <TextField
                    id="device-model-custom"
                    label={t.wizard.device.customModelLabel}
                    placeholder={t.wizard.device.modelPlaceholder}
                    required
                    value={modelValue}
                    onChange={(e) =>
                      setValue('model', e.target.value, {
                        shouldValidate: true,
                        shouldDirty: true,
                      })
                    }
                    error={getError(errors.model?.message)}
                  />
                )}
              </>
            )}
          </div>

          <div className="space-y-2.5">
            <SelectField
              id="device-android-select"
              label={t.wizard.device.androidVersion}
              required
              value={androidChoice}
              onChange={(e) => handleAndroidSelect(e.target.value)}
              error={
                androidChoice !== OTHER_OPTION
                  ? getError(errors.androidVersion?.message)
                  : undefined
              }
            >
              <option value="">{t.wizard.device.androidSelectPlaceholder}</option>
              {ANDROID_VERSIONS.map((ver) => (
                <option key={ver} value={ver}>
                  {ver}
                </option>
              ))}
              <option value={OTHER_OPTION}>{t.wizard.device.otherOption}</option>
            </SelectField>

            {androidChoice === OTHER_OPTION && (
              <TextField
                id="device-android-custom"
                label={t.wizard.device.customAndroidLabel}
                placeholder={t.wizard.device.androidPlaceholder}
                required
                value={androidValue}
                onChange={(e) =>
                  setValue('androidVersion', e.target.value, {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
                error={getError(errors.androidVersion?.message)}
              />
            )}
          </div>

          <TextField
            label={t.wizard.device.ownerName}
            placeholder={t.wizard.device.ownerPlaceholder}
            required
            error={getError(errors.ownerName?.message)}
            {...register('ownerName')}
          />
        </div>

        {/* Optional IMEI section — disabled by default */}
        <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)] p-4">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4 rounded border-[var(--border-strong)] accent-[var(--primary)]"
              {...register('imeiEnabled')}
            />
            <div>
              <span className="flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
                <Shield className="h-4 w-4 text-[var(--primary-ink)]" />
                {t.wizard.device.imeiToggle}
              </span>
              <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                {t.wizard.device.imeiHelper}
              </p>
            </div>
          </label>

          {imeiEnabled ? (
            <div className="max-w-sm pt-1">
              <TextField
                label={t.wizard.device.imeiLabel}
                placeholder={t.wizard.device.imeiPlaceholder}
                inputMode="numeric"
                error={getError(errors.imei?.message)}
                {...register('imei')}
              />
            </div>
          ) : (
            <p className="pl-7 text-xs font-medium text-[var(--text-muted)]">
              {t.wizard.device.imeiDisabledNote}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end border-t border-[var(--border)] pt-5">
          <Button
            type="submit"
            size="lg"
            variant="primary"
            loading={isSubmitting}
            iconRight={<ArrowRight className="h-4 w-4" />}
          >
            {t.common.next}
          </Button>
        </div>
      </Card>
    </form>
  )
}
