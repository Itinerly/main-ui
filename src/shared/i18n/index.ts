import { useMemo } from 'react'
import { hasMessage, type MessageKey, type Params, translate } from './messages'
import { useLang } from './store'
import type { Lang } from './types'

export { LANGS, type MessageKey, translate } from './messages'
export { browserLang, useLang } from './store'
export type { Lang } from './types'

/** Looks up a message in one language. */
export interface T {
  (key: MessageKey, params?: Params): string
  /** For a key built from data, such as a vehicle's name: null when there is no such message. */
  opt: (key: string, params?: Params) => string | null
  lang: Lang
}

/** The translator for a language, for code that is not a component (and for tests). */
export function translator(lang: Lang): T {
  const t = ((key, params) => translate(lang, key, params)) as T
  t.opt = (key, params) => (hasMessage(key) ? translate(lang, key, params) : null)
  t.lang = lang
  return t
}

/** The translator for the current language; a component that uses it redraws when that changes. */
export function useT(): T {
  const lang = useLang((s) => s.lang)
  return useMemo(() => translator(lang), [lang])
}

/** Keeps `<html lang>` right, and starts from the language kept on the device. */
export function setUpLanguage() {
  useLang.persist.rehydrate()
  const apply = (lang: Lang) => {
    document.documentElement.lang = lang
  }
  apply(useLang.getState().lang)
  useLang.subscribe((state) => apply(state.lang))
}
