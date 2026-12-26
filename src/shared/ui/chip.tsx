import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/shared/lib/utils'
import { Icon } from './icon'

/** A choice that is on or off. When on it shows a tick, so colour is not all that tells. */
export function Chip({
  pressed,
  children,
  className,
  ...rest
}: { pressed: boolean } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-pressed'>) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={cn(
        'flex min-h-tap items-center gap-1.5 rounded-chip border px-4 text-[15px]',
        pressed
          ? 'border-ink bg-ink font-semibold text-on-ink'
          : 'border-control-border bg-bg font-medium text-ink',
        className,
      )}
      {...rest}
    >
      {pressed && <Icon name="check" size={18} />}
      {children}
    </button>
  )
}
