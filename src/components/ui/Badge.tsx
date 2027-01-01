import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

export type BadgeTone = 'navy' | 'blue' | 'cyan' | 'emerald' | 'amber' | 'orange' | 'slate'

const toneMap: Record<BadgeTone, string> = {
  navy: 'bg-[#101B32] text-white border-[#101B32]',
  blue: 'bg-blue-50 text-blue-700 border-blue-200/80',
  cyan: 'bg-sky-50 text-sky-700 border-sky-200/80',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  amber: 'bg-amber-50 text-amber-800 border-amber-200/80',
  orange: 'bg-orange-50 text-orange-800 border-orange-200/80',
  slate: 'bg-slate-100 text-slate-700 border-slate-200/90',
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
