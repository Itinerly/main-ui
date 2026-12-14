import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/utils'

const BASE =
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-control text-sm font-medium whitespace-nowrap transition-all outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"

const VARIANTS = {
  default: 'bg-primary font-semibold text-primary-foreground hover:bg-primary/90',
  outline:
    'border border-control-border bg-transparent text-secondary-foreground hover:bg-accent hover:text-foreground',
  secondary: 'bg-control text-secondary-foreground hover:bg-accent hover:text-foreground',
}

const SIZES = {
  default: 'h-10 px-4 py-2 has-[>svg]:px-3',
  sm: 'h-8 gap-1.5 px-3 has-[>svg]:px-2.5',
  lg: 'h-11 px-[18px] text-[15px]',
  icon: 'size-10',
}

interface ButtonLook {
  variant?: keyof typeof VARIANTS
  size?: keyof typeof SIZES
  className?: string
}

/** How a button looks, for a link that should look like one. */
export function buttonClass({ variant = 'default', size = 'default', className }: ButtonLook = {}) {
  return cn(BASE, VARIANTS[variant], SIZES[size], className)
}

export function Button({
  variant,
  size,
  className,
  ...props
}: ComponentProps<'button'> & ButtonLook) {
  return <button className={buttonClass({ variant, size, className })} {...props} />
}
