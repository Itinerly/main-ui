import type { ReactNode } from 'react'

/**
 * One screen of the flow. The design is a phone's: on tablets it stays that width, in the middle; from
 * desktop width the map pages use the whole window and the others centre one column.
 */
export function Screen({ children }: { children: ReactNode }) {
  return (
    <main className="relative mx-auto h-full w-full max-w-[480px] overflow-hidden bg-bg text-ink md:border-x md:border-hairline lg:max-w-none lg:border-x-0">
      {children}
    </main>
  )
}
