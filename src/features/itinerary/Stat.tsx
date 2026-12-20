/** A labelled number in a stats row: the value, with its label under it. */
export function Stat({ label, value }: { label: string; value: string }) {
  return (
    // Reversed so the label stays first for screen readers, as a <dt> should.
    <div className="flex min-w-0 flex-col-reverse gap-0.5">
      <dt className="text-xs text-label">{label}</dt>
      <dd className="truncate text-[15px] font-semibold text-foreground">{value}</dd>
    </div>
  )
}
