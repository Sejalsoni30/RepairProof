import { ShieldCheck } from 'lucide-react'
import { cn } from '../../lib/cn'

export function BrandLogo({ inverted = false, className }: { inverted?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-xs ring-1',
          inverted
            ? 'bg-white/10 text-[#38BDF8] ring-white/15'
            : 'bg-[#17233C] text-[#38BDF8] ring-[#17233C]/10 dark:bg-[#1E2F4C] dark:ring-white/10',
        )}
      >
        <ShieldCheck className="h-5 w-5 stroke-[2.2]" />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'text-[17px] font-bold tracking-tight',
            inverted ? 'text-white' : 'text-[var(--text-primary)]',
          )}
        >
          Repair<span className="text-[var(--primary)]">Proof</span>
        </span>
      </span>
    </span>
  )
}
