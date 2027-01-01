/** Three routes from one start, as in public/favicon.svg, without its tile. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      strokeWidth="2.8"
      strokeLinecap="round"
      className="shrink-0"
    >
      <path d="M10 24Q6 16 9 8" stroke="var(--logo-a)" />
      <path d="M10 24Q14 13 24 8" stroke="var(--logo-b)" />
      <path d="M10 24Q18 20 25 23" stroke="var(--logo-c)" />
      <circle
        cx="10"
        cy="24"
        r="3.8"
        fill="var(--bg)"
        stroke="var(--logo-ring)"
        strokeWidth="2.6"
      />
      <circle cx="9" cy="8" r="3.6" fill="var(--logo-a)" />
      <circle cx="24" cy="8" r="3.6" fill="var(--logo-b)" />
      <circle cx="25" cy="23" r="3.6" fill="var(--logo-c)" />
    </svg>
  )
}

/** The logo and the name. */
export function Brand({ size = 28 }: { size?: number }) {
  return (
    <div className="flex items-center gap-2 font-bold" style={{ fontSize: size * 0.8 }}>
      <Logo size={size} />
      Itinerly
    </div>
  )
}
