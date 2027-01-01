import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, ArrowRight, Wrench } from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'
import {
  APPROVED_WORK_OPTIONS,
  localizeOptions,
  PROPOSED_REPAIR_OPTIONS,
  REPORTED_ISSUE_OPTIONS,
} from '../../constants/formPresets'
import { useLanguage } from '../../i18n/LanguageContext'
import { repairDetailsSchema } from '../../schemas/repairSchemas'
import type { RepairDetails } from '../../types/repair'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { TextAreaField, TextField } from '../ui/Input'
import { SelectWithOther } from '../ui/SelectWithOther'
import { EstimateBuilder } from './EstimateBuilder'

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
    control,
    setValue,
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
      estimateItems: initialValues.estimateItems ?? [],
      estimateApproval: initialValues.estimateApproval ?? { status: 'pending' },
    },
  })

  const reportedIssue = useWatch({ control, name: 'reportedIssue' })
  const proposedRepair = useWatch({ control, name: 'proposedRepair' })
  const customerApprovedWork = useWatch({ control, name: 'customerApprovedWork' })
  const estimateItems = useWatch({ control, name: 'estimateItems' }) ?? []

  const getError = (key?: string): string | undefined => {
    if (!key) return undefined
    const map = t.validation as Record<string, string>
    return map[key] || key
  }

  const otherLabel = t.wizard.device.otherOption
  const selectPrompt = lang === 'hi' ? 'चुनें...' : 'Select an option...'
  const specifyLabel = lang === 'hi' ? 'अपना विवरण लिखें' : 'Specify details'

  return (
    <form onSubmit={handleSubmit(onSaveAndNext)} noValidate>
      <Card className="space-y-6">
        <div className="flex items-start gap-3 border-b border-[var(--border)] pb-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-ink)]">
            <Wrench className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)] sm:text-xl">
              {t.wizard.shop.title}
            </h2>
            <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
              {t.wizard.shop.subtitle}
            </p>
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
            <SelectWithOther
              id="repair-reported-issue"
              label={t.wizard.shop.reportedIssue}
              required
              options={localizeOptions(REPORTED_ISSUE_OPTIONS, lang)}
              value={reportedIssue || ''}
              onChange={(v) =>
                setValue('reportedIssue', v, { shouldValidate: true, shouldDirty: true })
              }
              selectPlaceholder={selectPrompt}
              otherLabel={otherLabel}
              customLabel={specifyLabel}
              customPlaceholder={t.wizard.shop.reportedIssuePlaceholder}
              error={getError(errors.reportedIssue?.message)}
            />
          </div>
          <div className="sm:col-span-2">
            <SelectWithOther
              id="repair-proposed"
              label={t.wizard.shop.proposedRepair}
              required
              options={localizeOptions(PROPOSED_REPAIR_OPTIONS, lang)}
              value={proposedRepair || ''}
              onChange={(v) =>
                setValue('proposedRepair', v, { shouldValidate: true, shouldDirty: true })
              }
              selectPlaceholder={selectPrompt}
              otherLabel={otherLabel}
              customLabel={specifyLabel}
              customPlaceholder={t.wizard.shop.proposedRepairPlaceholder}
              error={getError(errors.proposedRepair?.message)}
            />
          </div>
          <TextField
            label={t.wizard.shop.estimatedCost}
            placeholder={t.wizard.shop.estimatedCostPlaceholder}
            inputMode="decimal"
            error={getError(errors.estimatedCost?.message)}
            {...register('estimatedCost')}
          />
          <SelectWithOther
            id="repair-approved"
            label={t.wizard.shop.customerApprovedWork}
            options={localizeOptions(APPROVED_WORK_OPTIONS, lang)}
            value={customerApprovedWork || ''}
            onChange={(v) =>
              setValue('customerApprovedWork', v, { shouldValidate: true, shouldDirty: true })
            }
            selectPlaceholder={selectPrompt}
            otherLabel={otherLabel}
            customLabel={specifyLabel}
            customPlaceholder={t.wizard.shop.customerApprovedPlaceholder}
            error={getError(errors.customerApprovedWork?.message)}
          />
          <div className="sm:col-span-2">
            <EstimateBuilder
              items={estimateItems}
              onChange={(nextItems, computedTotal) => {
                setValue('estimateItems', nextItems, { shouldDirty: true })
                if (nextItems.length > 0) {
                  setValue('estimatedCost', String(computedTotal), {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
              }}
            />
          </div>
          <div className="sm:col-span-2">
            <TextAreaField
              label={t.wizard.shop.additionalNotes}
              placeholder={t.wizard.shop.additionalNotesPlaceholder}
              rows={2}
              {...register('additionalNotes')}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-5">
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
