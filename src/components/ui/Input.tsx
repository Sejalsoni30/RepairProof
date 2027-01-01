import { ChevronDown } from 'lucide-react'
import {
  forwardRef,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { cn } from '../../lib/cn'

interface BaseFieldProps {
  label?: string
  helper?: string
  error?: string
  required?: boolean
  id?: string
}

const inputBaseClasses =
  'w-full rounded-xl border bg-[var(--surface-input)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors disabled:cursor-not-allowed disabled:bg-[var(--surface-secondary)] disabled:text-[var(--text-muted)]'

export const TextField = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & BaseFieldProps
>(function TextField({ label, helper, error, required, id, className, ...props }, ref) {
  const fieldId = id || props.name
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={fieldId} className="block text-sm font-semibold text-[var(--text-primary)]">
          {label}
          {required && <span className="ml-1 text-[var(--primary-ink)]">*</span>}
        </label>
      )}
      <input
        ref={ref}
        id={fieldId}
        className={cn(
          'min-h-11 px-3.5 py-2.5',
          inputBaseClasses,
          error
            ? 'border-[var(--danger)] focus:border-[var(--danger)]'
            : 'border-[var(--border)] hover:border-[var(--border-hover)] focus:border-[var(--primary)]',
          className,
        )}
        {...props}
      />
      {helper && !error && <p className="text-xs leading-relaxed text-[var(--text-muted)]">{helper}</p>}
      {error && <p className="text-xs font-medium text-[var(--danger)]">{error}</p>}
    </div>
  )
})

export const TextAreaField = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & BaseFieldProps
>(function TextAreaField({ label, helper, error, required, id, className, rows = 3, ...props }, ref) {
  const fieldId = id || props.name
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={fieldId} className="block text-sm font-semibold text-[var(--text-primary)]">
          {label}
          {required && <span className="ml-1 text-[var(--primary-ink)]">*</span>}
        </label>
      )}
      <textarea
        ref={ref}
        id={fieldId}
        rows={rows}
        className={cn(
          'resize-y px-3.5 py-2.5 leading-relaxed',
          inputBaseClasses,
          error
            ? 'border-[var(--danger)] focus:border-[var(--danger)]'
            : 'border-[var(--border)] hover:border-[var(--border-hover)] focus:border-[var(--primary)]',
          className,
        )}
        {...props}
      />
      {helper && !error && <p className="text-xs leading-relaxed text-[var(--text-muted)]">{helper}</p>}
      {error && <p className="text-xs font-medium text-[var(--danger)]">{error}</p>}
    </div>
  )
})

export const SelectField = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement> & BaseFieldProps
>(function SelectField({ label, helper, error, required, id, className, children, ...props }, ref) {
  const fieldId = id || props.name
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={fieldId} className="block text-sm font-semibold text-[var(--text-primary)]">
          {label}
          {required && <span className="ml-1 text-[var(--primary-ink)]">*</span>}
        </label>
      )}
      <div className="relative">
        <select
          ref={ref}
          id={fieldId}
          className={cn(
            'min-h-11 cursor-pointer appearance-none py-2.5 pr-10 pl-3.5',
            inputBaseClasses,
            error
              ? 'border-[var(--danger)] focus:border-[var(--danger)]'
              : 'border-[var(--border)] hover:border-[var(--border-strong)] focus:border-[var(--primary)]',
            className,
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
      </div>
      {helper && !error && <p className="text-xs leading-relaxed text-[var(--text-muted)]">{helper}</p>}
      {error && <p className="text-xs font-medium text-[var(--danger)]">{error}</p>}
    </div>
  )
})
