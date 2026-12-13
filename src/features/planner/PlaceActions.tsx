import { Ban, Pin } from 'lucide-react'
import type { Poi } from '@/api'
import { Button } from '@/shared/ui/button'
import { ruledOut, usePlacePicks } from './places'

const ACTIONS = [
  { pick: 'must', label: 'Must visit', Icon: Pin },
  { pick: 'never', label: 'Never visit', Icon: Ban },
] as const

/** On a place's card: always visit it, or never. Pressing the chosen one again takes it back. */
export function PlaceActions({ poi }: { poi: Poi }) {
  const { settings, pick } = usePlacePicks()
  const picked = settings.places[poi.id]
  const reason = ruledOut(poi, settings)
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2">
        {ACTIONS.map(({ pick: action, label, Icon }) => {
          const on = picked === action
          return (
            <Button
              key={action}
              type="button"
              variant={on ? 'default' : 'outline'}
              aria-pressed={on}
              disabled={action === 'must' && !on && reason !== null}
              onClick={() => pick(poi.id, on ? null : action)}
            >
              <Icon strokeWidth={1.8} aria-hidden />
              {label}
            </Button>
          )
        })}
      </div>
      {reason && picked !== 'never' && (
        <p className="text-[12.5px] text-warning">{reason}, so your preferences leave it out.</p>
      )}
    </div>
  )
}
