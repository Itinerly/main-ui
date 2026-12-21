import { useCallback, useState } from 'react'

/** The height of an element, kept up to date. Pass `ref` to it. */
export function useHeight(): { ref: (element: HTMLElement | null) => void; height: number } {
  const [height, setHeight] = useState(0)
  const [observer] = useState(
    () =>
      new ResizeObserver(
        ([entry]) => entry && setHeight(entry.target.getBoundingClientRect().height),
      ),
  )
  const ref = useCallback(
    (element: HTMLElement | null) => {
      observer.disconnect()
      if (element) {
        setHeight(element.getBoundingClientRect().height)
        observer.observe(element)
      }
    },
    [observer],
  )
  return { ref, height }
}
