import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '../../lib/cn'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  padded?: boolean
  interactive?: boolean
}

export function Card({ children, padded = true, interactive = false, className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-slate-200/80 bg-white shadow-soft',
        padded && 'p-5 sm:p-6',
        interactive &&
          'transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300/90 hover:shadow-elevated',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}
