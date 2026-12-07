/** A labelled number in a stats grid, e.g. VISITING / 3h 40m. */
export function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col">
      <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="truncate font-semibold text-heading">{value}</dd>
    </div>
  )
}
