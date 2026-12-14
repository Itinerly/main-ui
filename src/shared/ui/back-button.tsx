import { ChevronLeft } from 'lucide-react'
import { buttonClass } from './button'

/**
 * The way back from a page that shows the map, a button or a link: on top of the page, or on phones
 * floating over the map's top corner, where the sheet never covers it. Put a `BackLabel` in it.
 */
export const backButtonClass = buttonClass({
  variant: 'secondary',
  className:
    'self-start pr-3.5 pl-2.5 max-md:fixed max-md:top-3 max-md:left-3 max-md:size-11 max-md:rounded-full max-md:border max-md:border-edge max-md:bg-overlay max-md:p-0 max-md:text-overlay-foreground',
})

export function BackLabel({ children }: { children: string }) {
  return (
    <>
      <ChevronLeft className="max-md:size-5" strokeWidth={1.8} aria-hidden />
      <span className="max-md:sr-only">{children}</span>
    </>
  )
}
