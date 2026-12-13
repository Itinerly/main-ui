import { create } from 'zustand'
import { usePlanner, usePlanQuery } from '@/features/planner'
import { useWindowHeightPx } from '@/shared/lib/media'
import { useShownPath } from './shownPath'

/**
 * On phones the sidebar is a sheet over the map. It rests at one of three heights: only its top
 * row, part of the screen, or all of it.
 */
export type Snap = 'peek' | 'half' | 'full'

const SNAPS: Snap[] = ['peek', 'half', 'full']
const PEEK_PX = 84
/** Left of the map over a full sheet on the results, where the button back floats. */
const RESULTS_GAP_PX = 68
/** The handle above the page, with the sheet's edge. */
const HANDLE_PX = 29
/** The most of the screen that `half` grows to, for a page that then fits whole. */
const MOST_HALF = 0.65
/** How far ahead a flick carries the sheet. */
const FLICK_MS = 160

export interface SheetPage {
  /** A page starts at its own `initial` height; the one picked by hand lasts until the next page. */
  key: string
  initial: Snap
  /** The part of the screen that `half` takes. */
  half: number
  topGapPx: number
}

const STEP: SheetPage = { key: 'step', initial: 'full', half: 0.5, topGapPx: 0 }
const RESULTS: Record<'problem' | 'solving' | 'routes' | 'route', SheetPage> = {
  problem: { key: 'problem', initial: 'full', half: 0.5, topGapPx: RESULTS_GAP_PX },
  solving: { key: 'solving', initial: 'half', half: 0.5, topGapPx: RESULTS_GAP_PX },
  routes: { key: 'routes', initial: 'half', half: 0.5, topGapPx: RESULTS_GAP_PX },
  route: { key: 'route', initial: 'half', half: 0.64, topGapPx: RESULTS_GAP_PX },
}

/** Which sheet a page gets: the whole screen until there are routes to look at on the map. */
export function sheetPage(
  pathname: string,
  plan: { solving: boolean; routes: number } | null,
): SheetPage {
  if (!pathname.startsWith('/plan/results')) return { ...STEP, key: pathname }
  if (plan?.solving) return RESULTS.solving
  if (!plan?.routes) return RESULTS.problem
  return /^\/plan\/results\/./.test(pathname) ? RESULTS.route : RESULTS.routes
}

export function snapHeightPx(snap: Snap, page: SheetPage, screenPx: number): number {
  if (snap === 'peek') return PEEK_PX
  return snap === 'half' ? page.half * screenPx : screenPx - page.topGapPx
}

/** The page with a `half` high enough for all its content, if that leaves room for the map. */
export function fitted(page: SheetPage, contentPx: number, screenPx: number): SheetPage {
  const half = (contentPx + HANDLE_PX) / screenPx
  return half > page.half && half <= MOST_HALF ? { ...page, half } : page
}

/** Where a sheet let go at `heightPx` comes to rest; `velocity` is in px/ms, up is positive. */
export function restingSnap(
  heightPx: number,
  velocity: number,
  page: SheetPage,
  screenPx: number,
): Snap {
  const aim = heightPx + velocity * FLICK_MS
  const distance = (snap: Snap) => Math.abs(snapHeightPx(snap, page, screenPx) - aim)
  return SNAPS.reduce((best, snap) => (distance(snap) < distance(best) ? snap : best))
}

function snapCss(snap: Snap, page: SheetPage): string {
  if (snap === 'peek') return `calc(${PEEK_PX}px + env(safe-area-inset-bottom))`
  return snap === 'half' ? `${page.half * 100}%` : `calc(100% - ${page.topGapPx}px)`
}

interface SheetState {
  /** The height picked by hand, and the page it was picked on. */
  picked: { key: string; snap: Snap } | null
  /** The height under the finger, while it drags the sheet. */
  dragPx: number | null
  /** How high the content is of a page that tells it, with `sheetFit`. */
  contentPx: number
  drag: (heightPx: number) => void
  rest: (key: string, snap: Snap) => void
}

export const useSheetStore = create<SheetState>((set) => ({
  picked: null,
  dragPx: null,
  contentPx: 0,
  drag: (dragPx) => set({ dragPx }),
  rest: (key, snap) => set({ picked: { key, snap }, dragPx: null }),
}))

/** The sheet of the open page: its heights, the one it is at, and moving it to another. */
export function useSheet() {
  const pathname = useShownPath()
  const active = usePlanner((s) => s.active)
  const { data, isPending } = usePlanQuery(active?.search ?? null)
  const contentPx = useSheetStore((s) => s.contentPx)
  const page = fitted(
    sheetPage(pathname, active && { solving: isPending, routes: data?.alternatives.length ?? 0 }),
    contentPx,
    useWindowHeightPx(),
  )
  const picked = useSheetStore((s) => s.picked)
  const rest = useSheetStore((s) => s.rest)
  const snap = picked?.key === page.key ? picked.snap : page.initial
  return {
    page,
    snap,
    heightCss: snapCss(snap, page),
    moveTo: (next: Snap) => rest(page.key, next),
  }
}

/** A ref for a page's content, to open the sheet high enough to show all of it where it can. */
export function sheetFit(content: HTMLElement | null) {
  if (!content) return
  const observer = new ResizeObserver(() =>
    useSheetStore.setState({ contentPx: content.offsetHeight }),
  )
  observer.observe(content)
  return () => {
    observer.disconnect()
    useSheetStore.setState({ contentPx: 0 })
  }
}
