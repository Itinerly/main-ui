import { type InputHTMLAttributes, useId } from 'react'
import { useT } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { Icon } from './icon'

/** A labelled search box in the design's shape. */
export function SearchField({
  label,
  className,
  ...rest
}: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <label htmlFor={id} className="text-footnote text-ink-muted">
        {label}
      </label>
      <div className="flex h-[52px] items-center gap-2 rounded-field border border-control-border bg-surface px-3">
        <Icon name="search" size={20} className="text-ink-muted" />
        <input
          id={id}
          type="text"
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent text-body text-ink outline-none placeholder:text-ink-muted"
          {...rest}
        />
      </div>
    </div>
  )
}

/** A label, a number, and buttons to change it: the design's "Start at 10:00" row. */
export function Stepper({
  label,
  value,
  onLess,
  onMore,
  lessDisabled,
  moreDisabled,
}: {
  label: string
  value: string
  onLess: () => void
  onMore: () => void
  lessDisabled?: boolean
  moreDisabled?: boolean
}) {
  const t = useT()
  const button =
    'grid size-tap shrink-0 place-items-center rounded-chip bg-surface disabled:opacity-40'
  return (
    <div className="flex min-h-tap items-center gap-3">
      <div className="flex-1 text-body">{label}</div>
      <button
        type="button"
        aria-label={t('common.minus', { label: label.toLowerCase() })}
        onClick={onLess}
        disabled={lessDisabled}
        className={button}
      >
        <Icon name="minus" />
      </button>
      <output aria-label={label} className="min-w-14 text-center text-headline">
        {value}
      </output>
      <button
        type="button"
        aria-label={t('common.plus', { label: label.toLowerCase() })}
        onClick={onMore}
        disabled={moreDisabled}
        className={button}
      >
        <Icon name="plus" />
      </button>
    </div>
  )
}
