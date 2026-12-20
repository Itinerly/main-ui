import { type ClassValue, clsx } from 'clsx'
import type { MouseEvent } from 'react'
import { extendTailwindMerge } from 'tailwind-merge'

const twMerge = extendTailwindMerge({
  // The radius scale of styles/index.css, so that `rounded-full` replaces a `rounded-control`.
  extend: { theme: { radius: ['badge', 'segment', 'control', 'card', 'panel'] } },
})

/** Merge class names, letting later Tailwind classes win over earlier ones. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Whether a click on a link is for this tab. Others open a new tab or window, as links do. */
export function isPlainClick(event: MouseEvent): boolean {
  return !event.metaKey && !event.ctrlKey && !event.shiftKey && event.button === 0
}
