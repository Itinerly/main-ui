import { AlertTriangle, Info, XCircle } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'

const TONES = {
  info: { icon: Info, className: 'border-border bg-control text-foreground' },
  warning: { icon: AlertTriangle, className: 'border-warning/40 bg-warning/10 text-foreground' },
  error: { icon: XCircle, className: 'border-destructive/40 bg-destructive/10 text-foreground' },
} as const

interface NoticeProps {
  tone?: keyof typeof TONES
  title: string
  children?: ReactNode
  action?: ReactNode
  className?: string
}

/** A short message in a box: a timetable warning, an error, an empty result. */
export function Notice({ tone = 'info', title, children, action, className }: NoticeProps) {
  const { icon: Icon, className: toneClass } = TONES[tone]
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('flex gap-3 rounded-card border p-3', toneClass, className)}
    >
      <Icon
        className={cn(
          'mt-0.5 size-4 shrink-0',
          tone === 'error' && 'text-destructive',
          tone === 'warning' && 'text-warning',
        )}
        aria-hidden
      />
      <div className="flex min-w-0 flex-col gap-1">
        <p className="font-medium text-heading">{title}</p>
        {children && <div className="text-muted-foreground">{children}</div>}
        {action && <div className="mt-1">{action}</div>}
      </div>
    </div>
  )
}
