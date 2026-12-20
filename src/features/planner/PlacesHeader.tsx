import { ChevronLeft } from 'lucide-react'

/** The title of the step where places are picked, and the way back to the form. */
export function PlacesHeader({ onBack }: { onBack: () => void }) {
  return (
    <header className="flex items-center gap-1">
      <button
        type="button"
        aria-label="Back to the plan"
        onClick={onBack}
        className="-my-1 -ml-2 grid size-8 shrink-0 place-items-center rounded-control text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      >
        <ChevronLeft className="size-5" strokeWidth={1.8} aria-hidden />
      </button>
      <h1 className="font-serif text-[24px] leading-none font-normal">Any special places?</h1>
    </header>
  )
}
