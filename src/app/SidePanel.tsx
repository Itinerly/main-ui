import { type ReactNode, useLayoutEffect, useRef, useState } from 'react'
import { cn } from '@/shared/lib/utils'
import { SidebarHeader } from './SidebarHeader'

/** Scroll position per page, kept while you are on another one. */
const scrollMemory = new Map<string, number>()

/**
 * The sidebar: the header, then the page. A 400px panel beside the map on desktop, a bottom
 * sheet over the map on phones. Each `scrollKey` (the page path) keeps its scroll position
 * when you leave and come back. Pages pin their own top rows and footers with `sticky`.
 */
export function SidePanel({ children, scrollKey }: { children: ReactNode; scrollKey: string }) {
  const [expanded, setExpanded] = useState(true)
  const scroller = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const el = scroller.current
    if (!el) return
    el.scrollTop = scrollMemory.get(scrollKey) ?? 0
    const remember = () => scrollMemory.set(scrollKey, el.scrollTop)
    el.addEventListener('scroll', remember, { passive: true })
    return () => el.removeEventListener('scroll', remember)
  }, [scrollKey])

  return (
    <aside
      className={cn(
        'z-10 flex flex-col overflow-hidden border bg-panel',
        'md:w-[400px] md:shrink-0 md:rounded-panel',
        'max-md:absolute max-md:inset-x-0 max-md:bottom-0 max-md:rounded-t-panel max-md:border-b-0 max-md:shadow-[0_-8px_24px_rgb(0_0_0/0.25)]',
        expanded ? 'max-md:h-[62%]' : 'max-md:h-12',
      )}
    >
      <button
        type="button"
        className="flex shrink-0 justify-center py-2.5 md:hidden"
        aria-label={expanded ? 'Show more of the map' : 'Show the plan'}
        aria-expanded={expanded}
        onClick={() => setExpanded((e) => !e)}
      >
        <span className="h-1.5 w-10 rounded-full bg-edge" />
      </button>
      <SidebarHeader />
      <div ref={scroller} className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {children}
      </div>
    </aside>
  )
}
