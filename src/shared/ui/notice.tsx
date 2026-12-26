import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'
import { Icon } from './icon'

/** Something went wrong, and what to do next. Announced to screen readers when it appears. */
export function Alert({
  title,
  children,
  className,
}: {
  title: string
  children?: ReactNode
  className?: string
}) {
  return (
    <div
      role="alert"
      className={cn('flex gap-3 rounded-card border border-danger p-4 text-danger', className)}
    >
      <Icon name="warning" />
      <div>
        <div className="text-headline">{title}</div>
        {children && <div className="text-callout text-ink">{children}</div>}
      </div>
    </div>
  )
}
