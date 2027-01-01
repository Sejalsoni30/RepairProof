import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

export type BadgeTone = 'navy' | 'blue' | 'cyan' | 'emerald' | 'amber' | 'orange' | 'slate'

const toneMap: Record<BadgeTone, string> = {
  navy: 'bg-[var(--navy-btn)] text-[#F8FAFC] border-[var(--border-strong)]',
  blue: 'bg-[var(--primary-soft)] text-[var(--primary-ink)] border-[var(--primary-soft-border)]',
  cyan: 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent-border)]',
  emerald: 'bg-[var(--success-bg)] text-[var(--success)] border-[var(--success-border)]',
  amber: 'bg-[var(--warning-bg)] text-[var(--warning)] border-[var(--warning-border)]',
  orange: 'bg-[var(--orange-bg)] text-[var(--orange)] border-[var(--orange-border)]',
  slate: 'bg-[var(--surface-secondary)] text-[var(--text-secondary)] border-[var(--border)]',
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
