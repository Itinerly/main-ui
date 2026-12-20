import { useEffect } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Theme } from './colors'

export type { Theme }

interface ThemeState {
  theme: Theme
  setTheme: (theme: Theme) => void
}

/**
 * Light or dark, the viewer's choice, remembered across visits. Dark until they pick light.
 * index.html reads the same key before paint. Read from storage at startup
 * (`useThemeStore.persist.rehydrate()` in main.tsx), not on import.
 */
export const useThemeStore = create<ThemeState>()(
  persist((set) => ({ theme: 'dark', setTheme: (theme) => set({ theme }) }), {
    name: 'itinerly-theme',
    skipHydration: true,
    // Older visits could save "system", which no longer exists: anything but light is dark.
    merge: (saved, current) => ({
      ...current,
      theme: (saved as Partial<ThemeState> | undefined)?.theme === 'light' ? 'light' : 'dark',
    }),
  }),
)

/** The current theme. */
export function useTheme(): Theme {
  return useThemeStore((s) => s.theme)
}

/**
 * Keeps the `dark` class on <html> in step with the theme, and the colour of the bar around the
 * installed app. Mount once.
 */
export function useApplyTheme() {
  const theme = useTheme()
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    const panel = getComputedStyle(root).getPropertyValue('--panel')
    if (panel) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', panel)
  }, [theme])
}
