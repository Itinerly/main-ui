import type { ReactNode } from 'react'

/**
 * One screen of the flow. The design is a phone's: on wider screens it stays that width, in the
 * middle.
 */
export function Screen({ children }: { children: ReactNode }) {
  return (
    <main className="relative mx-auto h-full w-full max-w-[480px] overflow-hidden bg-bg text-ink md:border-x md:border-hairline">
      {children}
    </main>
  )
}
