import {
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  useLayoutEffect,
  useRef,
} from 'react'
import { useIsPhone } from '@/shared/lib/media'
import { cn } from '@/shared/lib/utils'
import { SidebarHeader } from './SidebarHeader'
import { useSheet } from './sheet'
import { useSheetDrag } from './useSheetDrag'

/** Scroll position per page, kept while you are on another one. */
const scrollMemory = new Map<string, number>()

/** The bar on top of the sheet. Dragging works on all of the sheet's top; a tap moves it a step. */
function SheetHandle() {
  const { snap, moveTo } = useSheet()
  const shown = snap === 'full'
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowUp') moveTo(snap === 'peek' ? 'half' : 'full')
    else if (event.key === 'ArrowDown') moveTo(snap === 'full' ? 'half' : 'peek')
    else return
    event.preventDefault()
  }
  return (
    <button
      type="button"
      className="flex shrink-0 cursor-grab justify-center pt-2.5 pb-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring md:hidden"
      aria-label={shown ? 'Show the map' : 'Show more of the panel'}
      aria-expanded={shown}
      onClick={() => moveTo(snap === 'half' ? 'full' : 'half')}
      onKeyDown={onKeyDown}
    >
      <span className="h-1.5 w-10 rounded-full bg-edge" />
    </button>
  )
}

/**
 * The sidebar: the header, then the page. A 400px panel beside the map on desktop, a sheet over
 * the map on phones (see `sheet.ts`). Each `scrollKey` (the page path) keeps its scroll position
 * when you leave and come back. Pages pin their own top rows and footers with `sticky`.
 *
 * A `bare` page has the panel to itself: no header, and on phones the whole screen. A plan's
 * results drop the header on phones only, where the map needs the room.
 */
export function SidePanel({
  children,
  scrollKey,
  bare = false,
}: {
  children: ReactNode
  scrollKey: string
  bare?: boolean
}) {
  const panel = useRef<HTMLElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const { page, snap } = useSheet()
  const coversMap = bare || (snap === 'full' && page.topGapPx === 0)
  useSheetDrag(panel, scroller, useIsPhone() && !bare)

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
      ref={panel}
      className={cn(
        // Clipped, not hidden: a low sheet is shorter than its page, and bringing a card into view
        // would scroll a hidden one, taking the handle out of reach.
        'z-10 flex flex-col overflow-clip border bg-panel',
        'md:w-[400px] md:shrink-0 md:rounded-panel',
        'max-md:absolute max-md:inset-x-0 max-md:bottom-0 max-md:border-x-0 max-md:border-b-0',
        bare ? 'max-md:h-full' : 'max-md:h-(--sheet-height)',
        // The height follows the finger at once, and slides the rest of the way.
        'max-md:transition-[height] max-md:duration-200 max-md:ease-out max-md:in-data-dragging:transition-none',
        coversMap
          ? 'max-md:border-t-0'
          : 'max-md:rounded-t-panel max-md:shadow-[0_-8px_24px_rgb(0_0_0/0.25)]',
      )}
    >
      {!bare && (
        <div className="shrink-0 max-md:touch-none max-md:select-none">
          <div className="flex flex-col">
            <SheetHandle />
          </div>
          <div className={cn(page.topGapPx > 0 && 'max-md:hidden')}>
            <SidebarHeader />
          </div>
        </div>
      )}
      <div
        ref={scroller}
        style={{ '--half-sheet': `${page.half * 100}dvh` } as CSSProperties}
        className={cn(
          'flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-contain [scrollbar-width:none]',
          // A sheet below half cuts the page off, so that what is pinned to its bottom does not
          // cover its top. 29px is the handle.
          !bare && 'max-md:min-h-[min(15rem,var(--half-sheet)-29px)]',
          !bare && snap === 'peek' && 'max-md:touch-none',
          // Pages do not use it, and a page that inherits it is restyled whole on every frame of a
          // drag, which a long list is too slow for.
          '[--sheet-height:initial]',
        )}
      >
        {children}
      </div>
    </aside>
  )
}
