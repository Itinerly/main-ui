import { useState } from 'react'
import { type City, pointName, type StartPoint, searchStartPoints } from '@/features/city'
import { useT } from '@/shared/i18n'
import { SearchField } from '@/shared/ui/field'

/**
 * "Start and end". The backend takes coordinates and has no geocoder, so the choices are the
 * city's well-known starting places. The day ends where it starts.
 */
export function StartPointField({
  city,
  value,
  ends: separateEnd = false,
  onChange,
}: {
  city: City
  value: StartPoint | null
  /** The day ends somewhere else, so this is the start only. */
  ends?: boolean
  onChange: (point: StartPoint) => void
}) {
  const t = useT()
  const [typed, setTyped] = useState<string | null>(null)
  const matches = typed === null ? [] : searchStartPoints(city, typed)

  return (
    <div className="flex flex-col gap-2">
      <SearchField
        label={separateEnd ? t('common.start') : t('common.startAndEnd')}
        placeholder={t('start.field.placeholder')}
        value={typed ?? (value ? pointName(value.name, t.lang) : '')}
        onFocus={() => setTyped('')}
        onChange={(e) => setTyped(e.target.value)}
        onBlur={() => setTimeout(() => setTyped(null), 150)}
      />
      {matches.length > 0 && (
        <ul className="flex flex-col overflow-hidden rounded-field border border-hairline">
          {matches.map((point) => (
            <li key={point.name} className="border-b border-hairline last:border-b-0">
              <button
                type="button"
                className="min-h-tap w-full px-3 text-left text-body"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onChange(point)
                  setTyped(null)
                }}
              >
                {pointName(point.name, t.lang)}
              </button>
            </li>
          ))}
        </ul>
      )}
      {typed !== null && typed.trim() !== '' && matches.length === 0 && (
        <p className="text-footnote text-ink-muted">{t('start.field.onlyKnown')}</p>
      )}
    </div>
  )
}
