import { Plus, X } from 'lucide-react'
import { useId, useState } from 'react'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { FieldError } from './fields'
import { addSearch } from './search'

interface OwnSearchesProps {
  value: string[]
  onChange: (searches: string[]) => void
}

/** Interests no chip covers, in the traveller's own words ("street art"). */
export function OwnSearches({ value, onChange }: OwnSearchesProps) {
  const inputId = useId()
  const [typed, setTyped] = useState('')
  const [error, setError] = useState<string>()

  const add = () => {
    const added = addSearch(value, typed)
    setError(added.error)
    if (added.error !== undefined) return
    onChange(added.searches)
    setTyped('')
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-[13px] text-muted-foreground">
        Something else?
      </label>
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-1" aria-label="Your own interests">
          {value.map((text) => (
            <li
              key={text}
              className="inline-flex h-7 max-md:h-9 max-w-full items-center gap-1 rounded-control bg-primary pr-0.5 pl-2.5 text-[13px] font-medium text-primary-foreground"
            >
              <span className="truncate">{text}</span>
              <button
                type="button"
                aria-label={`Remove ${text}`}
                onClick={() => onChange(value.filter((other) => other !== text))}
                className="grid size-6 max-md:size-8 shrink-0 place-items-center rounded-segment hover:bg-primary-foreground/15 focus-visible:outline-2 focus-visible:outline-ring"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <Input
          id={inputId}
          value={typed}
          placeholder="Street art"
          aria-invalid={error !== undefined}
          onChange={(event) => {
            setTyped(event.target.value)
            setError(undefined)
          }}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return
            // Enter would submit the planner's form, which this field is part of.
            event.preventDefault()
            add()
          }}
        />
        <Button
          type="button"
          onClick={add}
          variant="outline"
          size="icon"
          aria-label="Add interest"
          className="size-10"
        >
          <Plus strokeWidth={1.8} aria-hidden />
        </Button>
      </div>
      <FieldError message={error} />
    </div>
  )
}
