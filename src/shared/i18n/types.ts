/** One of a language's plural forms: `one`, `few`, `many`, `other`… as `Intl.PluralRules` names them. */
export type Plural = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string }

/** A string, or the forms of one that changes with a count. `{name}` is replaced by a parameter. */
export type Message = string | Plural

export type Messages = Record<string, Message>

export type Lang = 'en' | 'pl'
