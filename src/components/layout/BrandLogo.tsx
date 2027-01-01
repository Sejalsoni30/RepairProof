import { ShieldCheck } from 'lucide-react'
import { cn } from '../../lib/cn'

export function BrandLogo({ inverted = false, className }: { inverted?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-xs ring-1 transition-colors duration-150',
          inverted
            ? 'bg-white/10 text-[#34D399] ring-white/15'
            : 'bg-[#111827] text-[#34D399] ring-[#111827]/10 group-hover:bg-[#047857] group-hover:text-white dark:bg-[#1F2937] dark:ring-white/10 dark:group-hover:bg-[#047857]',
        )}
      >
        <ShieldCheck className="h-5 w-5 stroke-[2.2]" />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'text-[17px] font-bold tracking-tight',
            inverted ? 'text-[#F8FAFC]' : 'text-[var(--text-primary)]',
          )}
        >
          Repair
          <span className="text-[var(--primary-ink)] transition-colors group-hover:text-[var(--primary-ink-hover)]">
            Proof
          </span>
        </span>
      </span>
    </span>
  )
}
