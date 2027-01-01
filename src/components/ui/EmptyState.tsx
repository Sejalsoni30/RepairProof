import type { ReactNode } from 'react'
import { Card } from './Card'

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <Card className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-(--surface-secondary) text-(--primary) ring-1 ring-(--border)">
        {icon}
      </div>
      <h3 className="text-lg font-bold text-(--text-primary)">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-(--text-secondary)">
        {description}
      </p>
      {action && <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>}
    </Card>
  )
}
