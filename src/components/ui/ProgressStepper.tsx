import { Check } from 'lucide-react'
import { cn } from '../../lib/cn'

interface ProgressStepperProps {
  steps: readonly string[]
  currentStep: number
  onStepClick?: (stepNumber: number) => void
}

export function ProgressStepper({ steps, currentStep, onStepClick }: ProgressStepperProps) {
  const pct = Math.round(((currentStep - 1) / Math.max(1, steps.length - 1)) * 100)

  return (
    <div className="w-full">
      {/* Mobile compact bar */}
      <div className="mb-3 flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)] sm:hidden">
        <span>
          {currentStep} / {steps.length} — {steps[currentStep - 1]}
        </span>
        <span className="text-[var(--primary-ink)]">
          {Math.round((currentStep / steps.length) * 100)}%
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-secondary)] sm:hidden">
        <div
          className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
          style={{ width: `${(currentStep / steps.length) * 100}%` }}
        />
      </div>

      {/* Desktop horizontal stepper */}
      <div className="relative hidden sm:block">
        <div className="absolute top-4 right-8 left-8 h-0.5 bg-[var(--border)]">
          <div
            className="h-full bg-[var(--primary)] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
        <ol className="relative flex items-start justify-between">
          {steps.map((label, idx) => {
            const num = idx + 1
            const done = num < currentStep
            const active = num === currentStep
            const clickable = Boolean(onStepClick)
            return (
              <li key={label} className="flex flex-1 flex-col items-center text-center">
                <button
                  type="button"
                  disabled={!clickable}
                  onClick={() => onStepClick?.(num)}
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition-all',
                    done && 'border-[var(--primary)] bg-[var(--primary)] text-white',
                    active &&
                      'border-[var(--primary)] bg-[var(--surface)] text-[var(--primary-ink)] shadow-sm ring-4 ring-[var(--primary-soft)]',
                    !done &&
                      !active &&
                      'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text-muted)]',
                    clickable && 'cursor-pointer hover:scale-105 hover:border-[var(--primary-hover)]',
                  )}
                >
                  {done ? <Check className="h-4 w-4 stroke-[2.5]" /> : num}
                </button>
                <span
                  className={cn(
                    'mt-2 max-w-[96px] text-xs font-semibold leading-tight',
                    active
                      ? 'text-[var(--text-primary)]'
                      : done
                        ? 'text-[var(--primary-ink)]'
                        : 'text-[var(--text-muted)]',
                  )}
                >
                  {label}
                </span>
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}
