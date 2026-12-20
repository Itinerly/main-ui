import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'
import { BrokenRoute } from './route-art'

interface StatusCardProps {
  art: ReactNode
  title: string
  /** What is going on and what to do, read out together with the title. */
  children?: ReactNode
  /** Below the text, and not read out with it: buttons, a timer. */
  footer?: ReactNode
  role?: 'status' | 'alert'
  className?: string
}

/** What a page shows when it has only one thing to say: a picture, a title and a few words. */
export function StatusCard({
  art,
  title,
  children,
  footer,
  role = 'status',
  className,
}: StatusCardProps) {
  return (
    <section
      className={cn(
        'flex flex-col items-center gap-3 rounded-card border border-card-border bg-card px-6 pt-7 pb-6 text-center',
        className,
      )}
    >
      {art}
      <div role={role} className="flex flex-col items-center gap-2.5">
        <h1 className="mt-1.5 font-serif text-[28px] font-normal leading-[1.1] text-balance">
          {title}
        </h1>
        {children && (
          <div className="max-w-[290px] text-sm leading-[1.55] text-secondary-foreground">
            {children}
          </div>
        )}
      </div>
      {footer}
    </section>
  )
}

/** A page that failed, or leads nowhere: what happened, and the ways forward. */
export function ErrorCard({
  title,
  children,
  actions,
  className,
}: Pick<StatusCardProps, 'title' | 'children' | 'className'> & { actions: ReactNode }) {
  return (
    <StatusCard
      role="alert"
      art={<BrokenRoute />}
      title={title}
      className={className}
      footer={<div className="mt-1.5 flex flex-wrap justify-center gap-2.5">{actions}</div>}
    >
      {children}
    </StatusCard>
  )
}
