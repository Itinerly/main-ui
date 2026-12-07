import { useEffect, useSyncExternalStore } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ResolvedTheme } from './colors'

export type Theme = 'system' | 'light' | 'dark'

interface ThemeState {
  theme: Theme
  setTheme: (theme: Theme) => void
}

/**
 * The viewer's choice, remembered across visits. index.html reads the same key before paint.
 * Read from storage at startup (`useThemeStore.persist.rehydrate()` in main.tsx), not on import.
 */
export const useThemeStore = create<ThemeState>()(
  persist((set) => ({ theme: 'system', setTheme: (theme) => set({ theme }) }), {
    name: 'itinerly-theme',
    skipHydration: true,
  }),
)

const darkQuery = () => window.matchMedia('(prefers-color-scheme: dark)')

function subscribeToSystem(onChange: () => void) {
  const query = darkQuery()
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

/** Light or dark, after resolving "system" against the OS setting. */
export function useResolvedTheme(): ResolvedTheme {
  const theme = useThemeStore((s) => s.theme)
  const systemDark = useSyncExternalStore(subscribeToSystem, () => darkQuery().matches)
  if (theme === 'system') return systemDark ? 'dark' : 'light'
  return theme
}

/** Keeps the `dark` class on <html> in step with the resolved theme. Mount once. */
export function useApplyTheme() {
  const resolved = useResolvedTheme()
  useEffect(() => {
    document.documentElement.classList.toggle('dark', resolved === 'dark')
  }, [resolved])
}
