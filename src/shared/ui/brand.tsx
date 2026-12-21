/** The wordmark: a route from its open start to its solid end, and the name. */
export function Brand({ size = 28 }: { size?: number }) {
  return (
    <span className="flex items-center gap-2.5 text-ink" style={{ fontSize: size }}>
      <svg
        width="1em"
        height="1em"
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden
        className="shrink-0"
      >
        <g stroke="currentColor" strokeWidth="2">
          <path d="M6.5 18.5Q6.5 14 11 14H17Q21.5 14 21.5 9.5" />
          <circle cx="6.5" cy="21.5" r="3" />
        </g>
        <circle cx="21.5" cy="6.5" r="3.6" fill="currentColor" />
      </svg>
      <span className="font-bold leading-none tracking-tight">Itinerly</span>
    </span>
  )
}
