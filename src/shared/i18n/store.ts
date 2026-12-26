import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { LANGS } from './messages'
import type { Lang } from './types'

/** The first language the browser asks for that the app has, English if none. */
export function browserLang(languages: readonly string[] = navigator.languages ?? []): Lang {
  const codes = languages.map((l) => l.slice(0, 2).toLowerCase())
  return LANGS.find((lang) => lang === codes.find((c) => LANGS.includes(c as Lang))) ?? 'en'
}

interface LangState {
  lang: Lang
  setLang: (lang: Lang) => void
}

/** The language of the interface. Kept on the device, so that it stays after a refresh. */
export const useLang = create<LangState>()(
  persist((set) => ({ lang: browserLang(), setLang: (lang) => set({ lang }) }), {
    name: 'itinerly-lang',
    storage: createJSONStorage(() => localStorage),
    skipHydration: true,
  }),
)
