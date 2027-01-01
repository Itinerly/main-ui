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
  list: <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />,
  map: <path d="M9 4L4 6v14l5-2 6 2 5-2V4l-5 2zM9 4v14M15 6v14" />,
  star: <path d="M12 4l2.4 5 5.4.7-4 3.8 1 5.4L12 16.2l-4.8 2.7 1-5.4-4-3.8 5.4-.7z" />,
  tree: <path d="M12 21v-6M12 15c-4 0-6.5-2.5-6.5-5.5S8 4 12 3c4 1 6.5 3.5 6.5 6.5S16 15 12 15z" />,
  church: (
    <path d="M12 2v5M10 4h4M12 7l5 4v10H7V11zM10 21v-4a2 2 0 014 0v4M3 21v-6l4-2M21 21v-6l-4-2" />
  ),
  eye: (
    <>
      <path d="M3 12c2.5-4.5 5.5-6.5 9-6.5s6.5 2 9 6.5c-2.5 4.5-5.5 6.5-9 6.5S5.500 16.500 3 12z" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  frame: (
    <>
      <path d="M4 5h16v14H4z" />
      <path d="M7 16l3.500-5 3 3.500 1.500-2 2 3.500" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.500" />
      <path d="M12 7.500V12l3 2" />
    </>
  ),
  calendar: (
    <path d="M4 7.500a2 2 0 012-2h12a2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2zM4 10h16M8 3.500v4M16 3.500v4" />
  ),
  sliders: (
    <path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 5a2 2 0 100 4 2 2 0 000-4zM9 15a2 2 0 100 4 2 2 0 000-4z" />
  ),
  chevron: <path d="M9 5l7 7-7 7" />,
  locate: (
    <path d="M12 8.500a3.500 3.500 0 100 7 3.500 3.500 0 000-7zM12 3v3M12 18v3M3 12h3M18 12h3" />
  ),
  tram: (
    <path d="M7 4h10a3 3 0 013 3v7a3 3 0 01-3 3H7a3 3 0 01-3-3V7a3 3 0 013-3zM4 11h16M8 17v3M16 17v3" />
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
