import { type ClassValue, clsx } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

const twMerge = extendTailwindMerge({
  // The radius scale of styles/index.css, so that `rounded-full` replaces a `rounded-card`.
  extend: { theme: { radius: ['field', 'card', 'sheet', 'chip'] } },
})

/** Merge class names, letting later Tailwind classes win over earlier ones. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
