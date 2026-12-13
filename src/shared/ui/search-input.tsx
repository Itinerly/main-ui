import { Search } from 'lucide-react'
import type * as React from 'react'
import { cn } from '@/shared/lib/utils'
import { Input } from './input'

/** A search field with a magnifying glass. Name it with `aria-label`. */
function SearchInput({ className, ...props }: Omit<React.ComponentProps<'input'>, 'type'>) {
  return (
    <div className="relative">
      <Search
        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
        strokeWidth={1.8}
        aria-hidden
      />
      <Input type="search" autoComplete="off" className={cn('pl-10', className)} {...props} />
    </div>
  )
}

export { SearchInput }
