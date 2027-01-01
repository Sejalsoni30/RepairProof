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

export const TextField = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & BaseFieldProps
>(function TextField({ label, helper, error, required, id, className, ...props }, ref) {
  const fieldId = id || props.name
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={fieldId} className="block text-sm font-semibold text-[#101B32]">
          {label}
          {required && <span className="ml-1 text-[#2563EB]">*</span>}
        </label>
      )}
      <input
        ref={ref}
        id={fieldId}
        className={cn(
          'min-h-11 w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-slate-400 transition',
          'disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500',
          error
            ? 'border-rose-400 focus:border-rose-500'
            : 'border-slate-200 hover:border-slate-300 focus:border-[#2563EB]',
          className,
        )}
        {...props}
      />
      {helper && !error && <p className="text-xs leading-relaxed text-slate-500">{helper}</p>}
      {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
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
        <label htmlFor={fieldId} className="block text-sm font-semibold text-[#101B32]">
          {label}
          {required && <span className="ml-1 text-[#2563EB]">*</span>}
        </label>
      )}
      <textarea
        ref={ref}
        id={fieldId}
        rows={rows}
        className={cn(
          'w-full resize-y rounded-xl border bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#0F172A] placeholder:text-slate-400 transition',
          'disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500',
          error
            ? 'border-rose-400 focus:border-rose-500'
            : 'border-slate-200 hover:border-slate-300 focus:border-[#2563EB]',
          className,
        )}
        {...props}
      />
      {helper && !error && <p className="text-xs leading-relaxed text-slate-500">{helper}</p>}
      {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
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
        <label htmlFor={fieldId} className="block text-sm font-semibold text-[#101B32]">
          {label}
          {required && <span className="ml-1 text-[#2563EB]">*</span>}
        </label>
      )}
      <div className="relative">
        <select
          ref={ref}
          id={fieldId}
          className={cn(
            'min-h-11 w-full cursor-pointer appearance-none rounded-xl border bg-white py-2.5 pr-10 pl-3.5 text-sm text-[#0F172A] transition',
            'disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500',
            error
              ? 'border-rose-400 focus:border-rose-500'
              : 'border-slate-200 hover:border-slate-300 focus:border-[#2563EB]',
            className,
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
      </div>
      {helper && !error && <p className="text-xs leading-relaxed text-slate-500">{helper}</p>}
      {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
    </div>
  )
})
