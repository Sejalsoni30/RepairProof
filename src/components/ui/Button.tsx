import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '../../lib/cn'

export type ButtonVariant = 'primary' | 'secondary' | 'navy' | 'ghost' | 'danger' | 'outline'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  icon?: ReactNode
  iconRight?: ReactNode
  loading?: boolean
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-(--primary) text-white hover:bg-(--primary-hover) active:bg-(--primary-active) shadow-xs border border-transparent',
  navy:
    'bg-(--navy-btn) text-white hover:bg-(--navy-btn-hover) shadow-xs border border-transparent dark:border-(--border-strong)',
  secondary:
    'bg-(--surface) text-(--text-primary) hover:border-(--border-hover) hover:bg-(--surface-secondary) hover:text-(--primary-ink-hover) border border-(--border) shadow-xs',
  outline:
    'bg-transparent text-(--primary-ink) hover:bg-(--primary-soft-hover) hover:text-(--primary-ink-hover) hover:border-(--primary-hover) border border-(--primary-soft-border)',
  ghost:
    'bg-transparent text-(--text-secondary) hover:bg-(--primary-soft) hover:text-(--primary-ink-hover) border border-transparent',
  danger:
    'bg-rose-600 text-white hover:bg-rose-700 active:bg-rose-800 border border-transparent shadow-xs',
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-3.5 py-1.5 text-sm rounded-lg gap-1.5',
  md: 'min-h-11 px-4.5 py-2.5 text-sm rounded-xl gap-2',
  lg: 'min-h-12 px-6 py-3 text-base rounded-xl gap-2.5',
}

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  loading = false,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center font-semibold transition-all duration-150 select-none active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55',
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {loading ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : (
        icon
      )}
      <span>{children}</span>
      {!loading && iconRight}
    </button>
  )
}
