import { Ban, type LucideIcon, Pin } from 'lucide-react'
import type { PlacePick } from './search'

interface PickLook {
  label: string
  short: string
  Icon: LucideIcon
}

/** What the two ways to pick a place are called, wherever it is done or shown. */
export const PICKS: Record<PlacePick, PickLook> = {
  must: { label: 'Must visit', short: 'Must', Icon: Pin },
  never: { label: 'Never visit', short: 'Never', Icon: Ban },
}

export const PICK_ORDER = Object.keys(PICKS) as PlacePick[]
