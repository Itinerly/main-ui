import type { CSSProperties, ReactNode } from 'react'
import { useSheet, useSheetStore } from './sheet'

/**
 * The page's frame. It tells everything in it how high the phone's sheet is (`--sheet-height`), on
 * its own, so that dragging the sheet renders neither the page in it nor the map.
 */
export function Shell({ children }: { children: ReactNode }) {
  const { heightCss } = useSheet()
  const dragPx = useSheetStore((s) => s.dragPx)
  return (
    <main
      data-dragging={dragPx === null ? undefined : ''}
      style={{ '--sheet-height': dragPx === null ? heightCss : `${dragPx}px` } as CSSProperties}
      className="relative flex h-full bg-background md:gap-3 md:py-3 md:pr-[max(0.75rem,env(safe-area-inset-right))] md:pl-[max(0.75rem,env(safe-area-inset-left))]"
    >
      {children}
    </main>
  )
}
