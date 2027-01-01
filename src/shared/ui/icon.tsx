import { useT } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'

/** The design's line icons: 24px grid, 1.75 stroke, round ends. */
const PATHS = {
  pin: (
    <>
      <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  flag: (
    <>
      <path d="M6 21V4" />
      <path d="M6 5h11l-2 4 2 4H6" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" />
    </>
  ),
  sights: <path d="M4 9l8-5 8 5H4zM6.5 9v8M10 9v8M14 9v8M17.5 9v8M4 20h16" />,
  walker: (
    <>
      <circle cx="13.5" cy="4.5" r="1.8" />
      <path d="M13 8l-3.5 3-1.5 3M13 8l2.5 3.5 3 1M11.5 11.5L12 16l-3 5M12 16l3.5 2.5L16 21" />
    </>
  ),
  check: <path d="M5 13l4 4L19 7" />,
  back: <path d="M15 5l-7 7 7 7" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  ban: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M6.5 6.5l11 11" />
    </>
  ),
  warning: (
    <>
      <path d="M12 4l9 16H3z" />
      <path d="M12 10v4M12 17v.5" />
    </>
  ),
} as const

export type IconName = keyof typeof PATHS

/** Decorative unless given a `label`; a control that holds only an icon names itself instead. */
export function Icon({
  name,
  size = 24,
  label,
  className,
}: {
  name: IconName
  size?: number
  label?: string
  className?: string
}) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    className: cn('shrink-0', className),
  } as const
  if (label) {
    return (
      <svg {...common} role="img" aria-label={label}>
        <title>{label}</title>
        {PATHS[name]}
      </svg>
    )
  }
  return (
    <svg {...common} aria-hidden>
      {PATHS[name]}
    </svg>
  )
}

/** A filled star: a place the traveller asked for. */
export function MustStar({ size = 18 }: { size?: number }) {
  const t = useT()
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      role="img"
      aria-label={t('common.mustInclude')}
      className="shrink-0 fill-must stroke-must-edge"
      strokeWidth="1.5"
      strokeLinejoin="round"
    >
      <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
    </svg>
  )
}
