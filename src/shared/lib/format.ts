/**
 * `95` -> `'1h 35m'`, `40` -> `'40 min'`. For durations in a plan. Alone, an "m" would read as
 * metres next to a distance.
 */
export function formatMinutes(minutes: number): string {
  const rounded = Math.round(minutes)
  const hours = Math.floor(rounded / 60)
  const mins = rounded % 60
  if (hours === 0) return `${mins} min`
  return mins === 0 ? `${hours}h` : `${hours}h ${mins}m`
}

/** `(1, 'place')` -> `'1 place'`, `(1200, 'place')` -> `'1,200 places'`. */
export function counted(count: number, noun: string): string {
  return `${count.toLocaleString('en-GB')} ${count === 1 ? noun : `${noun}s`}`
}

/** `1234` -> `'1.2 km'`, `450` -> `'450 m'`. */
export function formatDistance(meters: number): string {
  return meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${Math.round(meters)} m`
}

/** `'historical_site'` -> `'Historical site'`. A readable fallback for unknown enum values. */
export function humanize(value: string): string {
  const words = value.toLowerCase().replaceAll('_', ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}
