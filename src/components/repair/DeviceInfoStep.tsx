import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, Shield, Smartphone } from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'
import { useLanguage } from '../../i18n/LanguageContext'
import { deviceInfoSchema } from '../../schemas/repairSchemas'
import type { DeviceInfo } from '../../types/repair'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { TextField } from '../ui/Input'

interface DeviceInfoStepProps {
  initialValues: DeviceInfo
  onSaveAndNext: (values: DeviceInfo) => Promise<void>
}

export function DeviceInfoStep({ initialValues, onSaveAndNext }: DeviceInfoStepProps) {
  const { t } = useLanguage()

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<DeviceInfo>({
    resolver: zodResolver(deviceInfoSchema),
    defaultValues: initialValues,
  })

  const imeiEnabled = useWatch({ control, name: 'imeiEnabled' })

  const getError = (key?: string): string | undefined => {
    if (!key) return undefined
    const map = t.validation as Record<string, string>
    return map[key] || key
  }

  const onSubmit = async (data: DeviceInfo) => {
    await onSaveAndNext({
      ...data,
      imei: data.imeiEnabled ? data.imei.trim() : '',
    })
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <Card className="space-y-6">
        <div className="flex items-start gap-3 border-b border-slate-100 pb-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
            <Smartphone className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#101B32] sm:text-xl">{t.wizard.device.title}</h2>
            <p className="mt-0.5 text-sm text-slate-600">{t.wizard.device.subtitle}</p>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label={t.wizard.device.brand}
            placeholder={t.wizard.device.brandPlaceholder}
            required
            error={getError(errors.brand?.message)}
            {...register('brand')}
          />
          <TextField
            label={t.wizard.device.model}
            placeholder={t.wizard.device.modelPlaceholder}
            required
            error={getError(errors.model?.message)}
            {...register('model')}
          />
          <TextField
            label={t.wizard.device.androidVersion}
            placeholder={t.wizard.device.androidPlaceholder}
            required
            error={getError(errors.androidVersion?.message)}
            {...register('androidVersion')}
          />
          <TextField
            label={t.wizard.device.ownerName}
            placeholder={t.wizard.device.ownerPlaceholder}
            required
            error={getError(errors.ownerName?.message)}
            {...register('ownerName')}
          />
        </div>

        {/* Optional IMEI section — disabled by default */}
        <div className="rounded-2xl border border-slate-200 bg-[#F5F7FB]/80 p-4 space-y-3">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4 rounded border-slate-300 text-[#2563EB] accent-[#2563EB]"
              {...register('imeiEnabled')}
            />
            <div>
              <span className="flex items-center gap-1.5 text-sm font-semibold text-[#101B32]">
                <Shield className="h-4 w-4 text-[#2563EB]" />
                {t.wizard.device.imeiToggle}
              </span>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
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
            <p className="pl-7 text-xs font-medium text-slate-500">
              {t.wizard.device.imeiDisabledNote}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end border-t border-slate-100 pt-5">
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
