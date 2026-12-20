import { type RefObject, useEffect, useRef } from 'react'
import { restingSnap, type Snap, snapHeightPx, useSheet, useSheetStore } from './sheet'

/** A press that moves less than this is a tap. */
const SLOP_PX = 4

interface Drag {
  startY: number
  startHeightPx: number
  lastY: number
  lastTime: number
  /** px/ms, up is positive. */
  velocity: number
  /** Whether it began on the page, where it may be a scroll instead. */
  inPage: boolean
  /** Undecided until it moves further than a tap does. */
  moves: 'sheet' | 'page' | null
}

/**
 * Drag the sheet by anything above its page, by a part of the page marked `data-sheet-grip` (its
 * title), by all of it once it is down, or pull the page down when it is scrolled to its top. Any
 * other drag on the page scrolls it, so that the map stays in view while reading.
 */
export function useSheetDrag(
  sheet: RefObject<HTMLElement | null>,
  scroller: RefObject<HTMLElement | null>,
  enabled: boolean,
) {
  const { page, snap } = useSheet()
  const latest = useRef({ page, snap })
  latest.current = { page, snap }

  useEffect(() => {
    const el = sheet.current
    if (!el || !enabled) return
    let drag: Drag | null = null

    const isPage = (target: EventTarget | null) =>
      target instanceof Element &&
      latest.current.snap !== 'peek' &&
      !!scroller.current?.contains(target) &&
      !target.closest('[data-sheet-grip]')

    const begin = (y: number, target: EventTarget | null) => {
      drag = {
        startY: y,
        startHeightPx: el.offsetHeight,
        lastY: y,
        lastTime: performance.now(),
        velocity: 0,
        inPage: isPage(target),
        moves: null,
      }
    }
    /** Whether the sheet took the move, rather than the page. */
    const move = (y: number): boolean => {
      if (!drag || y === drag.lastY) return drag?.moves === 'sheet'
      if (drag.moves === null) {
        if (drag.inPage) {
          // Decided at once: a scroll the browser has begun cannot be taken over.
          const pulled = y > drag.startY && (scroller.current?.scrollTop ?? 0) <= 0
          drag.moves = pulled ? 'sheet' : 'page'
        } else {
          if (Math.abs(y - drag.startY) < SLOP_PX) return false
          drag.moves = 'sheet'
          // From here on, so that the sheet does not jump by what it took to decide.
          drag.startY = y
        }
      }
      if (drag.moves === 'page') return false
      const now = performance.now()
      drag.velocity = (drag.lastY - y) / Math.max(1, now - drag.lastTime)
      drag.lastY = y
      drag.lastTime = now
      const limit = (at: Snap) => snapHeightPx(at, latest.current.page, window.innerHeight)
      const heightPx = drag.startHeightPx + drag.startY - y
      useSheetStore.getState().drag(Math.min(limit('full'), Math.max(limit('peek'), heightPx)))
      return true
    }
    const end = () => {
      const { dragPx, rest } = useSheetStore.getState()
      if (drag && dragPx !== null) {
        const { page } = latest.current
        // A finger that stopped before letting go is not a flick.
        const velocity = performance.now() - drag.lastTime > 80 ? 0 : drag.velocity
        rest(page.key, restingSnap(dragPx, velocity, page, window.innerHeight))
      }
      drag = null
    }

    const onTouchStart = (event: TouchEvent) => {
      const [touch, second] = event.touches
      if (touch && !second) begin(touch.clientY, event.target)
    }
    const onTouchMove = (event: TouchEvent) => {
      const [touch] = event.touches
      // Cancelled, or the page would scroll (or the browser reload) along with it.
      if (touch && move(touch.clientY) && event.cancelable) event.preventDefault()
    }

    // With a mouse (a narrow window) the page never drags, as a wheel scrolls it.
    const onMouseMove = (event: MouseEvent) => {
      // Let go where the window could not hear of it.
      if (event.buttons === 0) onMouseUp()
      else move(event.clientY)
    }
    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
      if (useSheetStore.getState().dragPx !== null) {
        // The click that ends a drag is not a click on the handle or the header.
        const swallow = (event: MouseEvent) => {
          event.stopPropagation()
          event.preventDefault()
        }
        window.addEventListener('click', swallow, { capture: true, once: true })
        setTimeout(() => window.removeEventListener('click', swallow, { capture: true }))
      }
      end()
    }
    const onMouseDown = (event: MouseEvent) => {
      if (event.button !== 0 || isPage(event.target)) return
      begin(event.clientY, event.target)
      window.addEventListener('mousemove', onMouseMove)
      window.addEventListener('mouseup', onMouseUp)
    }

    el.addEventListener('touchstart', onTouchStart, { passive: true })
    el.addEventListener('touchmove', onTouchMove, { passive: false })
    el.addEventListener('touchend', end)
    el.addEventListener('touchcancel', end)
    el.addEventListener('mousedown', onMouseDown)
    return () => {
      el.removeEventListener('touchstart', onTouchStart)
      el.removeEventListener('touchmove', onTouchMove)
      el.removeEventListener('touchend', end)
      el.removeEventListener('touchcancel', end)
      el.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
      useSheetStore.setState({ dragPx: null })
    }
  }, [sheet, scroller, enabled])
}
