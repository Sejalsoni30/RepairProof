import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BatteryCharging,
  CheckCircle2,
  HelpCircle,
  Info,
  MinusCircle,
  Square,
  Volume2,
} from 'lucide-react'
import { useState } from 'react'
import {
  BATTERY_LEVEL_OPTIONS,
  BATTERY_TEMP_OPTIONS,
  localizeOptions,
  SKIP_REASON_OPTIONS,
} from '../../constants/formPresets'
import { HARDWARE_TESTS } from '../../constants/hardwareTests'
import { useSpeechGuidance } from '../../hooks/useSpeechGuidance'
import { useLanguage } from '../../i18n/LanguageContext'
import { cn } from '../../lib/cn'
import { countChecklistProgress } from '../../lib/comparison'
import type { CheckStatus, HardwareCheckEntry, HardwareChecklistMap, HardwareTestId } from '../../types/repair'
import { CheckStatusBadge } from '../records/StatusBadge'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { TextAreaField } from '../ui/Input'
import { Modal } from '../ui/Modal'
import { SelectWithOther } from '../ui/SelectWithOther'
import { GuidedDiagnosticsPanel } from './GuidedDiagnosticsPanel'

interface HardwareChecklistStepProps {
  mode: 'before' | 'after'
  values: HardwareChecklistMap
  referenceBefore?: HardwareChecklistMap
  onChange: (next: HardwareChecklistMap) => void
  onBack?: () => void
  onFinish: () => void
}

export function HardwareChecklistStep({
  mode,
  values,
  referenceBefore,
  onChange,
  onBack,
  onFinish,
}: HardwareChecklistStepProps) {
  const { lang, t } = useLanguage()
  const { speaking, voiceWarning, supported, speak, stop } = useSpeechGuidance(lang)

  const [activeIdx, setActiveIdx] = useState(0)
  const [skipModalOpen, setSkipModalOpen] = useState(false)
  const [skipReasonInput, setSkipReasonInput] = useState('')
  const [batteryHint, setBatteryHint] = useState<string | null>(null)

  const currentTest = HARDWARE_TESTS[activeIdx]
  const currentText = lang === 'hi' ? currentTest.hi : currentTest.en
  const altText = lang === 'hi' ? currentTest.en : currentTest.hi
  const entry = values[currentTest.id]
  const progress = countChecklistProgress(values)

  const updateEntry = (testId: HardwareTestId, patch: Partial<HardwareCheckEntry>) => {
    const prev = values[testId]
    onChange({
      ...values,
      [testId]: {
        ...prev,
        ...patch,
        checkedAt: new Date().toISOString(),
      },
    })
  }

  const tryReadBrowserBattery = async () => {
    const nav = navigator as Navigator & {
      getBattery?: () => Promise<{ level: number; charging: boolean }>
    }
    if (typeof nav.getBattery !== 'function') {
      setBatteryHint(
        lang === 'hi'
          ? 'यह ब्राउज़र Battery API उपलब्ध नहीं कराता। कृपया फोन स्क्रीन देखकर मान लिखें।'
          : 'This browser does not expose the optional Battery API. Please read the status bar manually.',
      )
      return
    }
    try {
      const bat = await nav.getBattery()
      const pct = `${Math.round(bat.level * 100)}%`
      const chg = bat.charging
        ? lang === 'hi'
          ? 'चार्ज हो रहा है'
          : 'Charging'
        : lang === 'hi'
          ? 'चार्ज नहीं हो रहा'
          : 'Not charging'
      updateEntry(currentTest.id, {
        measuredValue: currentTest.id === 'battery_level' ? pct : `${pct} (${chg})`,
        notes: entry.notes || `Browser API hint: ${pct}, ${chg}`,
      })
      setBatteryHint(
        lang === 'hi'
          ? `ब्राउज़र से पढ़ा गया (यदि यह वही फोन है): ${pct} • ${chg}`
          : `Read from this browser (only valid if opened on the phone being inspected): ${pct} • ${chg}`,
      )
    } catch {
      setBatteryHint(
        lang === 'hi'
          ? 'बैटरी जानकारी उपलब्ध नहीं हो सकी। कृपया मैनुअली दर्ज करें।'
          : 'Could not read battery info. Please enter manually.',
      )
    }
  }

  const handleStatusSelect = (status: Exclude<CheckStatus, null | 'skipped'>) => {
    updateEntry(currentTest.id, { status, skipReason: '' })
  }

  const openSkipDialog = () => {
    setSkipReasonInput(entry.skipReason || '')
    setSkipModalOpen(true)
  }

  const confirmSkip = () => {
    updateEntry(currentTest.id, {
      status: 'skipped',
      skipReason: skipReasonInput.trim() || (lang === 'hi' ? 'कारण दर्ज नहीं' : 'No reason specified'),
    })
    setSkipModalOpen(false)
    if (activeIdx < HARDWARE_TESTS.length - 1) {
      stop()
      setActiveIdx((i) => i + 1)
    }
  }

  const goToIndex = (idx: number) => {
    stop()
    setActiveIdx(idx)
  }

  const handleNextItem = () => {
    stop()
    if (activeIdx < HARDWARE_TESTS.length - 1) {
      setActiveIdx((i) => i + 1)
    } else {
      onFinish()
    }
  }

  const handlePrevItem = () => {
    stop()
    if (activeIdx > 0) {
      setActiveIdx((i) => i - 1)
    } else if (onBack) {
      onBack()
    }
  }

  return (
    <div className="space-y-5">
      {/* Honest Browser Capability Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-(--warning-border) bg-(--warning-bg) px-4 py-3.5 text-(--warning)">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <div className="text-xs leading-relaxed sm:text-sm">
          <p className="font-bold">{t.wizard.hardware.browserNoticeTitle}</p>
          <p className="mt-0.5 text-(--text-secondary)">{t.wizard.hardware.browserNoticeBody}</p>
        </div>
      </div>

      {/* Progress Strip */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-(--text-primary) sm:text-lg">
              {mode === 'before' ? t.wizard.hardware.title : t.after.title}
            </h2>
            <p className="text-xs text-(--text-muted)">{t.wizard.hardware.markAllHint}</p>
          </div>
          <Badge tone="blue">
            {t.wizard.hardware.progressLabel}: {progress.completed} / {progress.total}
          </Badge>
        </div>

        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-(--surface-secondary)">
          <div
            className="h-full rounded-full bg-(--primary) transition-all duration-300"
            style={{ width: `${(progress.completed / progress.total) * 100}%` }}
          />
        </div>

        <div
          className="mt-4 flex gap-1.5 overflow-x-auto pb-1"
          role="tablist"
          aria-label={t.wizard.hardware.testNavLabel}
        >
          {HARDWARE_TESTS.map((test, idx) => {
            const itemStatus = values[test.id].status
            const active = idx === activeIdx
            return (
              <button
                key={test.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => goToIndex(idx)}
                className={cn(
                  'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition',
                  active
                    ? 'border-(--primary) bg-(--primary) text-white shadow-xs'
                    : itemStatus === 'working'
                      ? 'border-(--success-border) bg-(--success-bg) text-(--success)'
                      : itemStatus === 'problem'
                        ? 'border-(--warning-border) bg-(--warning-bg) text-(--warning)'
                        : itemStatus === 'unable' || itemStatus === 'skipped'
                          ? 'border-(--border-strong) bg-(--surface-secondary) text-(--text-primary)'
                          : 'border-(--border) bg-(--surface) text-(--text-secondary) hover:bg-(--surface-secondary)',
                )}
              >
                <span>{idx + 1}.</span>
                <span>{lang === 'hi' ? test.hi.label : test.en.label}</span>
              </button>
            )
          })}
        </div>
      </Card>

      {/* Active Guided Check Card */}
      <Card className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-(--border) pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="navy">
                {activeIdx + 1} / {HARDWARE_TESTS.length}
              </Badge>
              <Badge tone="cyan">{t.common.userReportedBadge}</Badge>
            </div>
            <h3 className="text-xl font-extrabold text-(--text-primary) sm:text-2xl">
              {currentText.label}
            </h3>
            <p className="text-xs font-medium text-(--text-muted)">{altText.label}</p>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            {speaking ? (
              <Button
                size="sm"
                variant="navy"
                icon={<Square className="h-3.5 w-3.5 fill-current" />}
                onClick={stop}
              >
                {t.common.stopVoice}
              </Button>
            ) : (
              <Button
                size="sm"
                variant="secondary"
                icon={<Volume2 className="h-4 w-4 text-(--primary-ink)" />}
                onClick={() => speak(currentText.voiceInstruction)}
                disabled={!supported}
              >
                {t.common.replayVoice}
              </Button>
            )}
            <span className="text-[11px] text-(--text-muted)">{t.common.voiceHint}</span>
          </div>
        </div>

        {/* Bilingual Clear Instructions */}
        <div className="space-y-2 rounded-2xl border border-(--primary-soft-border) bg-(--surface-secondary) p-4 sm:p-5">
          <p className="text-base leading-relaxed font-semibold text-(--text-primary)">
            {currentText.shortInstruction}
          </p>
          <p className="text-xs leading-relaxed text-(--text-secondary) sm:text-sm">
            {altText.shortInstruction}
          </p>
          {voiceWarning && (
            <p className="mt-2 rounded-lg border border-(--warning-border) bg-(--warning-bg) px-3 py-1.5 text-xs font-medium text-(--warning)">
              {t.common.voiceUnavailable}
            </p>
          )}
        </div>

        <GuidedDiagnosticsPanel
          key={currentTest.id}
          testId={currentTest.id}
          onAppendNote={(snippet) =>
            updateEntry(currentTest.id, {
              notes: entry.notes ? `${entry.notes} | ${snippet}` : snippet,
            })
          }
        />

        {mode === 'after' && referenceBefore && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-(--border) bg-(--surface-secondary) px-4 py-2.5 text-sm">
            <span className="font-semibold text-(--text-secondary)">{t.after.beforeRefLabel}</span>
            <div className="flex flex-wrap items-center gap-2">
              <CheckStatusBadge status={referenceBefore[currentTest.id].status} />
              {referenceBefore[currentTest.id].measuredValue && (
                <Badge tone="slate">{referenceBefore[currentTest.id].measuredValue}</Badge>
              )}
              {referenceBefore[currentTest.id].notes && (
                <span className="text-xs text-(--text-muted)">
                  ({referenceBefore[currentTest.id].notes})
                </span>
              )}
            </div>
          </div>
        )}

        {/* Touch-friendly Status Selection */}
        <div className="grid gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => handleStatusSelect('working')}
            className={cn(
              'flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left transition',
              entry.status === 'working'
                ? 'border-(--success) bg-(--success-bg) text-(--text-primary) shadow-xs'
                : 'border-(--border) bg-(--surface) text-(--text-primary) hover:border-(--success-border) hover:bg-(--surface-secondary)',
            )}
          >
            <CheckCircle2
              className={cn(
                'h-6 w-6 shrink-0',
                entry.status === 'working' ? 'text-(--success)' : 'text-(--text-muted)',
              )}
            />
            <span className="text-sm font-bold">{t.checkStatus.working}</span>
          </button>

          <button
            type="button"
            onClick={() => handleStatusSelect('problem')}
            className={cn(
              'flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left transition',
              entry.status === 'problem'
                ? 'border-(--warning) bg-(--warning-bg) text-(--text-primary) shadow-xs'
                : 'border-(--border) bg-(--surface) text-(--text-primary) hover:border-(--warning-border) hover:bg-(--surface-secondary)',
            )}
          >
            <AlertCircle
              className={cn(
                'h-6 w-6 shrink-0',
                entry.status === 'problem' ? 'text-(--warning)' : 'text-(--text-muted)',
              )}
            />
            <span className="text-sm font-bold">{t.checkStatus.problem}</span>
          </button>

          <button
            type="button"
            onClick={() => handleStatusSelect('unable')}
            className={cn(
              'flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left transition',
              entry.status === 'unable'
                ? 'border-(--border-strong) bg-(--surface-muted) text-(--text-primary) shadow-xs'
                : 'border-(--border) bg-(--surface) text-(--text-primary) hover:border-(--border-strong) hover:bg-(--surface-secondary)',
            )}
          >
            <HelpCircle
              className={cn(
                'h-6 w-6 shrink-0',
                entry.status === 'unable' ? 'text-(--text-primary)' : 'text-(--text-muted)',
              )}
            />
            <span className="text-sm font-bold">{t.checkStatus.unable}</span>
          </button>
        </div>

        {entry.status === 'skipped' && (
          <div className="flex items-center gap-2 rounded-xl border border-(--border) bg-(--surface-secondary) px-3.5 py-2 text-xs text-(--text-secondary)">
            <MinusCircle className="h-4 w-4 text-(--text-muted)" />
            <span>
              <strong>{t.checkStatus.skipped}:</strong> {entry.skipReason}
            </span>
          </div>
        )}

        {currentTest.hasValueField && currentText.valueLabel && (
          <div className="max-w-md space-y-2.5">
            <SelectWithOther
              key={currentTest.id}
              id={`hw-val-${currentTest.id}`}
              label={currentText.valueLabel}
              options={localizeOptions(
                currentTest.id === 'battery_level'
                  ? BATTERY_LEVEL_OPTIONS
                  : BATTERY_TEMP_OPTIONS,
                lang,
              )}
              value={entry.measuredValue}
              onChange={(v) => updateEntry(currentTest.id, { measuredValue: v })}
              selectPlaceholder={lang === 'hi' ? 'चुनें...' : 'Select...'}
              otherLabel={t.wizard.device.otherOption}
              customLabel={lang === 'hi' ? 'सटीक मान लिखें' : 'Enter exact value'}
              customPlaceholder={currentText.valuePlaceholder}
            />
            {(currentTest.id === 'battery_level' || currentTest.id === 'charging') && (
              <div className="space-y-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  icon={<BatteryCharging className="h-3.5 w-3.5" />}
                  onClick={() => void tryReadBrowserBattery()}
                >
                  {lang === 'hi'
                    ? 'ब्राउज़र बैटरी जानकारी पढ़ने का प्रयास करें (वैकल्पिक)'
                    : 'Read browser battery hint (if accessible)'}
                </Button>
                {batteryHint && (
                  <p className="text-[11px] leading-relaxed text-(--text-secondary)">
                    {batteryHint}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        <TextAreaField
          label={t.wizard.hardware.notesLabel}
          placeholder={t.wizard.hardware.notesPlaceholder}
          rows={2}
          value={entry.notes}
          onChange={(e) => updateEntry(currentTest.id, { notes: e.target.value })}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-(--border) pt-5">
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              icon={<ArrowLeft className="h-4 w-4" />}
              onClick={handlePrevItem}
            >
              {t.common.back}
            </Button>
            <Button
              variant="ghost"
              icon={<MinusCircle className="h-4 w-4" />}
              onClick={openSkipDialog}
            >
              {t.common.skip}
            </Button>
          </div>

          <Button
            variant="primary"
            size="lg"
            iconRight={<ArrowRight className="h-4 w-4" />}
            onClick={handleNextItem}
          >
            {activeIdx < HARDWARE_TESTS.length - 1
              ? t.common.next
              : mode === 'before'
                ? `${t.common.next}: ${t.wizard.stepLabels[2]}`
                : `${t.common.next}: ${t.after.colDiff}`}
          </Button>
        </div>
      </Card>

      <Modal
        open={skipModalOpen}
        title={t.wizard.hardware.skipDialogTitle}
        description={t.wizard.hardware.skipDialogDesc}
        onClose={() => setSkipModalOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSkipModalOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button variant="navy" onClick={confirmSkip}>
              {t.wizard.hardware.skipConfirmBtn}
            </Button>
          </>
        }
      >
        <SelectWithOther
          id="hw-skip-reason"
          label={t.wizard.hardware.skipReasonLabel}
          options={localizeOptions(SKIP_REASON_OPTIONS, lang)}
          value={skipReasonInput}
          onChange={setSkipReasonInput}
          selectPlaceholder={lang === 'hi' ? 'कारण चुनें...' : 'Select a reason...'}
          otherLabel={t.wizard.device.otherOption}
          customLabel={lang === 'hi' ? 'अपना कारण लिखें' : 'Specify reason'}
          customPlaceholder={t.wizard.hardware.skipReasonPlaceholder}
        />
      </Modal>
    </div>
  )
}
