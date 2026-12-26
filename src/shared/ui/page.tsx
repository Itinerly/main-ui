import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'

/**
 * A screen of text and controls (no map). It scrolls as a whole, and on wide screens its content
 * stays one readable column in the middle.
 */
export function Page({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className="h-full overflow-y-auto">
      <div
        className={cn(
          'mx-auto flex min-h-full w-full max-w-[560px] flex-col gap-6 px-4 pt-safe pb-safe lg:pt-16',
          className,
        )}
      >
        {children}
      </div>
    </div>
  )
}
