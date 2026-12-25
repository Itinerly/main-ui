import { en } from './en'
import { pl } from './pl'
import type { Lang, Message } from './types'

export type MessageKey = keyof typeof en
export type Params = Record<string, string | number>

const DICTIONARIES: Record<Lang, Record<MessageKey, Message>> = { en, pl }

export const LANGS: Lang[] = ['en', 'pl']

function fill(template: string, params: Params): string {
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => String(params[name] ?? whole))
}

/**
 * The text for `key` in `lang`. A message with forms (`one`, `few`, `many`, `other`) takes the one
 * the language uses for `params.count`; `{name}` in any text is replaced by `params.name`.
 */
export function translate(lang: Lang, key: MessageKey, params: Params = {}): string {
  const message = DICTIONARIES[lang][key]
  if (typeof message === 'string') return fill(message, params)
  const form =
    typeof params.count === 'number'
      ? new Intl.PluralRules(lang).select(params.count)
      : ('other' as const)
  return fill(message[form] ?? message.other, params)
}

/** Whether `key` is a message at all: for keys built from data, such as a vehicle's name. */
export function hasMessage(key: string): key is MessageKey {
  return key in en
}
