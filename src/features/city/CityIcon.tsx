import type { ReactNode } from 'react'
import { cn } from '@/shared/lib/utils'
import { Icon } from '@/shared/ui/icon'

/** What each city is known by, drawn on a 48px grid. */
const PATHS: Record<string, ReactNode> = {
  // rogal świętomarciński
  poznan: (
    <>
      <path d="M5 35C5 20 13 12 24 12s19 8 19 23c0 3-4 4-6 1.500C34 30 30 27 24 27s-10 3-13 9.500C9 39 5 38 5 35z" />
      <path d="M13 17.500l4 11M24 12v15M35 17.500l-4 11" />
      <path d="M18 18h.01M29.500 19h.01M10 29h.01M38 28h.01" strokeWidth="3.500" />
    </>
  ),
  // a Wrocław dwarf
  wroclaw: (
    <>
      <path d="M12 21C15 13 20 6 31 4c-2 4-1 6 1 9 2 3 3 5 4 8z" />
      <path d="M10 21h28" />
      <path d="M14 25c-2 9 3 17 10 19 7-2 12-10 10-19" />
      <circle cx="24" cy="27" r="3" />
      <path d="M17 31c3 3 5 2 7 0 2 2 4 3 7 0M19 24h.01M29 24h.01" />
    </>
  ),
  // the Wawel dragon
  krakow: (
    <>
      <path d="M13 44c0-9 8-9 8-16 0-3-1-4-3-5l-7 1-4-5 9-3c1-5 5-8 10-8l-1-4 6 5 6-2-3 6c3 3 4 7 4 11 0 11-7 11-7 21" />
      <path d="M11 24l5 3-9 2M34 22l8-4-2 8 4 4-9 2" />
      <path d="M22 16h.01" strokeWidth="3.500" />
    </>
  ),
  // the Żuraw port crane
  gdansk: (
    <>
      <path d="M5 38V20l5-9 5 9v18M33 38V20l5-9 5 9v18" />
      <path d="M15 22l9-13 9 13M15 22h18v9H15z" />
      <path d="M24 31v5M21 36h6" />
      <path d="M3 43c3-3 6-3 9 0s6 3 9 0 6-3 9 0 6 3 9 0" />
    </>
  ),
  // Big Ben
  'greater-london': (
    <>
      <path d="M24 3v5M18 16l6-9 6 9M17 16h14v13H17zM19 29v15M29 29v15M14 44h20M24 32v9" />
      <circle cx="24" cy="22.500" r="4" />
      <path d="M24 20.500v2h2" />
    </>
  ),
  // Sagrada Família
  barcelona: (
    <>
      <path d="M7 44V26c0-7 2-12 3.500-15 1.500 3 3.500 8 3.500 15v18M34 44V26c0-7 2-12 3.500-15 1.500 3 3.500 8 3.500 15v18M16 44V20c0-7 2-11 3-14 1 3 3 7 3 14v24M26 44V20c0-7 2-11 3-14 1 3 3 7 3 14v24M4 44h40M22 44v-7a2 2 0 014 0v7" />
    </>
  ),
  // the Colosseum
  roma: (
    <>
      <path d="M5 42V20c3-6 11-9 19-9 4 0 8 .700 11 2v7h8v22zM5 24h30M5 33h38" />
      <path d="M10 42v-4a2.500 2.500 0 015 0v4M21.500 42v-4a2.500 2.500 0 015 0v4M33 42v-4a2.500 2.500 0 015 0v4M10 33v-3a2.500 2.500 0 015 0v3M21.500 33v-3a2.500 2.500 0 015 0v3M10 24v-3M18 24v-5M27 24v-5" />
    </>
  ),
}

/** Decorative: the city's name is always beside it. A city with no drawing has a pin. */
export function CityIcon({
  slug,
  size = 36,
  className,
}: {
  slug: string
  size?: number
  className?: string
}) {
  const drawing = PATHS[slug]
  if (!drawing) return <Icon name="pin" size={size} className={className} />
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth={size >= 32 ? 2.4 : 2.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('shrink-0', className)}
    >
      {drawing}
    </svg>
  )
}
