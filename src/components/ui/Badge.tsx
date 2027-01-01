import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

export type BadgeTone = 'navy' | 'blue' | 'cyan' | 'emerald' | 'amber' | 'orange' | 'slate'

const toneMap: Record<BadgeTone, string> = {
  navy: 'bg-(--navy-btn) text-soft-white border-(--border-strong)',
  blue: 'bg-(--primary-soft) text-(--primary-ink) border-(--primary-soft-border)',
  cyan: 'bg-(--accent-soft) text-(--accent) border-(--accent-border)',
  emerald: 'bg-(--success-bg) text-(--success) border-(--success-border)',
  amber: 'bg-(--warning-bg) text-(--warning) border-(--warning-border)',
  orange: 'bg-(--orange-bg) text-(--orange) border-(--orange-border)',
  slate: 'bg-(--surface-secondary) text-(--text-secondary) border-(--border)',
}

export function Badge({
  children,
  tone = 'slate',
  className,
}: {
  children: ReactNode
  tone?: BadgeTone
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
        toneMap[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
