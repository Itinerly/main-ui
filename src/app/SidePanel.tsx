import { type ReactNode, useLayoutEffect, useRef, useState } from 'react'
import { cn } from '@/shared/lib/utils'

/** Scroll position per page, kept while the panel is hidden (e.g. on Explore). */
const scrollMemory = new Map<string, number>()

/**
 * The planning panel: a 400px column beside the map on desktop, a bottom sheet over the map
 * on phones. Each `scrollKey` (usually the page path) keeps its scroll position when you
 * leave and come back.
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
        'z-10 flex flex-col bg-background',
        'md:w-[400px] md:shrink-0 md:border-r',
        'max-md:absolute max-md:inset-x-0 max-md:bottom-0 max-md:rounded-t-xl max-md:border-t max-md:shadow-[0_-8px_24px_rgba(0,0,0,0.18)]',
        expanded ? 'max-md:h-[60%]' : 'max-md:h-12',
      )}
    >
      <button
        type="button"
        className="flex shrink-0 justify-center py-2.5 md:hidden"
        aria-label={expanded ? 'Show more of the map' : 'Show the plan'}
        aria-expanded={expanded}
        onClick={() => setExpanded((e) => !e)}
      >
        <span className="h-1.5 w-10 rounded-full bg-border" />
      </button>
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto">
        {children}
      </div>
    </aside>
  )
}
