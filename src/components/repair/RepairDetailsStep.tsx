import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, ArrowRight, Wrench } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { useLanguage } from '../../i18n/LanguageContext'
import { repairDetailsSchema } from '../../schemas/repairSchemas'
import type { RepairDetails } from '../../types/repair'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { TextAreaField, TextField } from '../ui/Input'

interface RepairDetailsStepProps {
  initialValues: RepairDetails
  onBack: () => void
  onSaveAndNext: (values: RepairDetails) => Promise<void>
}

export function RepairDetailsStep({
  initialValues,
  onBack,
  onSaveAndNext,
}: RepairDetailsStepProps) {
  const { lang, t } = useLanguage()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RepairDetails>({
    resolver: zodResolver(repairDetailsSchema),
    defaultValues: {
      ...initialValues,
      shopPhone: initialValues.shopPhone ?? '',
      shopEmail: initialValues.shopEmail ?? '',
      shopAddress: initialValues.shopAddress ?? '',
      expectedCompletionDate: initialValues.expectedCompletionDate ?? '',
      initialInspectionNotes: initialValues.initialInspectionNotes ?? '',
      shopDamageObservations: initialValues.shopDamageObservations ?? '',
    },
  })

  const getError = (key?: string): string | undefined => {
    if (!key) return undefined
    const map = t.validation as Record<string, string>
    return map[key] || key
  }

  return (
    <form onSubmit={handleSubmit(onSaveAndNext)} noValidate>
      <Card className="space-y-6">
        <div className="flex items-start gap-3 border-b border-slate-100 pb-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
            <Wrench className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#101B32] sm:text-xl">{t.wizard.shop.title}</h2>
            <p className="mt-0.5 text-sm text-slate-600">{t.wizard.shop.subtitle}</p>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label={t.wizard.shop.shopName}
            placeholder={t.wizard.shop.shopNamePlaceholder}
            required
            error={getError(errors.shopName?.message)}
            {...register('shopName')}
          />
          <TextField
            label={t.wizard.shop.technicianName}
            placeholder={t.wizard.shop.technicianPlaceholder}
            error={getError(errors.technicianName?.message)}
            {...register('technicianName')}
          />
          <TextField
            label={lang === 'hi' ? 'शॉप संपर्क नंबर (वैकल्पिक)' : 'Shop phone (optional)'}
            placeholder="+91 98XXXXXXXX"
            {...register('shopPhone')}
          />
          <TextField
            label={lang === 'hi' ? 'अनुमानित पूरा होने की तिथि' : 'Expected completion date'}
            type="date"
            {...register('expectedCompletionDate')}
          />
          <div className="sm:col-span-2">
            <TextField
              label={lang === 'hi' ? 'शॉप का पता (वैकल्पिक)' : 'Shop address (optional)'}
              placeholder={lang === 'hi' ? 'बाज़ार, सेक्टर या शहर' : 'Market, sector, or city'}
              {...register('shopAddress')}
            />
          </div>
          <div className="sm:col-span-2">
            <TextAreaField
              label={t.wizard.shop.reportedIssue}
              placeholder={t.wizard.shop.reportedIssuePlaceholder}
              required
              rows={2}
              error={getError(errors.reportedIssue?.message)}
              {...register('reportedIssue')}
            />
          </div>
          <div className="sm:col-span-2">
            <TextAreaField
              label={t.wizard.shop.proposedRepair}
              placeholder={t.wizard.shop.proposedRepairPlaceholder}
              required
              rows={2}
              error={getError(errors.proposedRepair?.message)}
              {...register('proposedRepair')}
            />
          </div>
          <TextField
            label={t.wizard.shop.estimatedCost}
            placeholder={t.wizard.shop.estimatedCostPlaceholder}
            inputMode="decimal"
            error={getError(errors.estimatedCost?.message)}
            {...register('estimatedCost')}
          />
          <TextField
            label={t.wizard.shop.customerApprovedWork}
            placeholder={t.wizard.shop.customerApprovedPlaceholder}
            error={getError(errors.customerApprovedWork?.message)}
            {...register('customerApprovedWork')}
          />
          <div className="sm:col-span-2">
            <TextAreaField
              label={t.wizard.shop.additionalNotes}
              placeholder={t.wizard.shop.additionalNotesPlaceholder}
              rows={2}
              {...register('additionalNotes')}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
          <Button variant="secondary" icon={<ArrowLeft className="h-4 w-4" />} onClick={onBack}>
            {t.common.back}
          </Button>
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
