import { type RefObject, useEffect, useRef } from 'react'
import { justClicked } from './inView'

/** How long after a wheel, touch or key the page still scrolls by it, rather than by the app. */
const SCROLLED_BY_HAND_MS = 1000
/** How far apart the clicks of a double one can be. A finger is not exact. */
const DOUBLE_CLICK_PX = 30

/** The page around a list: the part of the shell that scrolls. */
function scrollerOf(list: HTMLElement): HTMLElement | null {
  let el = list.parentElement
  while (el && !/auto|scroll/.test(getComputedStyle(el).overflowY)) el = el.parentElement
  return el
}

const itemsOf = (list: HTMLElement) => [...list.querySelectorAll<HTMLElement>('[data-item]')]

/**
 * Keeps a list's scroll and its item in view the same. It tells which item the page is scrolled
 * to, by the item's `data-item`. The line that picks it goes from the first item to the last along
 * with the scroll, so that each gets its turn, wherever on the screen it is. At the page's top it is
 * none of them: null.
 *
 * `clicked` is the item that a click brought into view instead, in the list or on the map: the page
 * scrolls to where the line picks it. Both move at once, from under the second click of a double
 * one, so that opens the same item wherever it lands.
 */
export function useScrolledTo(
  list: RefObject<HTMLElement | null>,
  onReach: (item: string | null, byHand: boolean) => void,
  clicked: string | null,
  onOpen: (item: string) => void,
) {
  const latest = useRef({ onReach, clicked, onOpen })
  useEffect(() => {
    latest.current = { onReach, clicked, onOpen }
  })

  useEffect(() => {
    let last: string | null = null
    let lastInput = Number.NEGATIVE_INFINITY

    const onInput = () => {
      lastInput = performance.now()
    }
    // What a press leads to is the app's own doing, until the finger moves.
    const onPress = () => {
      lastInput = Number.NEGATIVE_INFINITY
    }
    const onScroll = ({ target: page }: Event) => {
      if (!(page instanceof HTMLElement) || !list.current || !page.contains(list.current)) return
      const byHand = performance.now() - lastInput < SCROLLED_BY_HAND_MS
      // A flick scrolls on long after the finger has left.
      if (byHand) onInput()
      const progress = page.scrollTop / Math.max(1, page.scrollHeight - page.clientHeight)
      const { top, height } = list.current.getBoundingClientRect()
      const lineY = top + Math.min(1, progress) * height
      const reached = itemsOf(list.current).findLast(
        (item) => item.getBoundingClientRect().top <= lineY,
      )
      const item = (page.scrollTop > 4 && reached?.dataset.item) || null
      if (item === last) return
      last = item
      latest.current.onReach(item, byHand)
    }

    const passive = { capture: true, passive: true }
    const inputs = ['wheel', 'touchmove', 'keydown'] as const
    for (const input of inputs) document.addEventListener(input, onInput, passive)
    document.addEventListener('pointerdown', onPress, passive)
    // Scroll events do not bubble; the page that scrolls is the shell's.
    document.addEventListener('scroll', onScroll, passive)
    return () => {
      for (const input of inputs) document.removeEventListener(input, onInput, passive)
      document.removeEventListener('pointerdown', onPress, passive)
      document.removeEventListener('scroll', onScroll, passive)
    }
  }, [list])

  useEffect(() => {
    let lastClick = { x: 0, y: 0 }
    const onClick = (event: MouseEvent) => {
      const { clientX: x, clientY: y } = event
      const near = Math.hypot(x - lastClick.x, y - lastClick.y) <= DOUBLE_CLICK_PX
      lastClick = { x, y }
      const { clicked, onOpen } = latest.current
      if (!clicked || !near || !justClicked()) return
      event.preventDefault()
      event.stopPropagation()
      onOpen(clicked)
    }
    // The second press of a double click would select the text under it.
    const onMouseDown = (event: MouseEvent) => {
      if (event.detail > 1 && justClicked()) event.preventDefault()
    }
    // Before whatever is under the cursor by now gets it, in the list or on the map.
    document.addEventListener('click', onClick, { capture: true })
    document.addEventListener('mousedown', onMouseDown, { capture: true })
    return () => {
      document.removeEventListener('click', onClick, { capture: true })
      document.removeEventListener('mousedown', onMouseDown, { capture: true })
    }
  }, [])

  // After every render, as a place clicked on the map can be another day's, which comes later.
  const scrolledFor = useRef<string | null>(null)
  useEffect(() => {
    const el = list.current
    const page = el && scrollerOf(el)
    if (clicked === null) scrolledFor.current = null
    if (!clicked || !page || scrolledFor.current === clicked) return
    const items = itemsOf(el)
    const index = items.findIndex((item) => item.dataset.item === clicked)
    if (index < 0) return
    scrolledFor.current = clicked
    // To the middle of its turn, which lasts until the next item's.
    const { top, height, bottom } = el.getBoundingClientRect()
    const starts = items[index]?.getBoundingClientRect().top ?? top
    const ends = items[index + 1]?.getBoundingClientRect().top ?? bottom
    const progress = ((starts + ends) / 2 - top) / Math.max(1, height)
    page.scrollTo({
      top: progress * (page.scrollHeight - page.clientHeight),
      behavior: 'smooth',
    })
  })
}
