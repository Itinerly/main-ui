import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/shared/lib/utils'
import { Icon, type IconName } from './icon'

const VARIANTS = {
  /** The one action of a screen: the full-width pill. */
  primary: 'h-[52px] w-full bg-ink text-on-ink',
  quiet: 'min-h-tap bg-surface px-5 text-ink',
} as const

/** A pill button. */
export function Button({
  variant = 'primary',
  className,
  type = 'button',
  ...rest
}: { variant?: keyof typeof VARIANTS } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      className={cn(
        'flex items-center justify-center gap-2 rounded-chip text-headline disabled:opacity-40',
        VARIANTS[variant],
        className,
      )}
      {...rest}
    />
  )
}

/** A round 44px button that holds only an icon, so it needs a name. */
export function IconButton({
  icon,
  label,
  className,
  type = 'button',
  ...rest
}: { icon: IconName; label: string } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'>) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cn(
        'grid size-tap shrink-0 place-items-center rounded-chip bg-surface text-ink disabled:opacity-40',
        className,
      )}
      {...rest}
    >
      <Icon name={icon} />
    </button>
  )
}
