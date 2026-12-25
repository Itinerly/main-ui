import { LANGS, type Lang, useLang, useT } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'

const NAMES: Record<Lang, string> = { en: 'EN', pl: 'PL' }

/** Two buttons, EN and PL. Each language is named in itself, so it can be found from the other. */
export function LanguageSwitch({ className }: { className?: string }) {
  const t = useT()
  const { lang, setLang } = useLang()
  return (
    <fieldset
      className={cn('m-0 flex min-w-0 gap-1 rounded-chip border-0 bg-surface p-1', className)}
    >
      <legend className="sr-only">{t('lang.label')}</legend>
      {LANGS.map((code) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-pressed={code === lang}
          onClick={() => setLang(code)}
          className={cn(
            'min-h-9 rounded-chip px-3 text-footnote font-semibold',
            code === lang ? 'bg-ink text-on-ink' : 'text-ink',
          )}
        >
          {NAMES[code]}
        </button>
      ))}
    </fieldset>
  )
}
