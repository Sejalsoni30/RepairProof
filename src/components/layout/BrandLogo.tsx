import { ShieldCheck } from 'lucide-react'
import { cn } from '../../lib/cn'

export function BrandLogo({ inverted = false, className }: { inverted?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 sm:gap-2.5', className)}>
      <span
        className={cn(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl shadow-xs ring-1 transition-colors duration-150 sm:h-9 sm:w-9',
          inverted
            ? 'bg-white/10 text-[#34D399] ring-white/15'
            : 'bg-charcoal text-[#34D399] ring-charcoal/10 group-hover:bg-emerald-hover group-hover:text-white dark:bg-charcoal-light dark:ring-white/10 dark:group-hover:bg-emerald-hover',
        )}
      >
        <ShieldCheck className="h-4.5 w-4.5 stroke-[2.2] sm:h-5 sm:w-5" />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'text-[15.5px] font-bold tracking-tight sm:text-[17px]',
            inverted ? 'text-soft-white' : 'text-(--text-primary)',
          )}
        >
          Repair
          <span className="text-(--primary-ink) transition-colors group-hover:text-(--primary-ink-hover)">
            Proof
          </span>
        </span>
      </span>
    </span>
  )
}
