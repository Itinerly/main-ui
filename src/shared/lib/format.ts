/**
 * `95` -> `'1 h 35 min'`, `40` -> `'40 min'`, `120` -> `'2 h'`. For durations in a plan; the unit
 * is always spelled, so that a time never reads as metres.
 */
export function formatMinutes(minutes: number): string {
  const rounded = Math.round(minutes)
  const hours = Math.floor(rounded / 60)
  const mins = rounded % 60
  if (hours === 0) return `${mins} min`
  return mins === 0 ? `${hours} h` : `${hours} h ${mins} min`
}

/** `(1, 'stop')` -> `'1 stop'`, `(6, 'stop')` -> `'6 stops'`. */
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

/** `'10:00'` plus `90` minutes -> `'11:30'`; a wall-clock time, capped at the end of the day. */
export function addMinutesToClock(clock: string, minutes: number): string {
  const [hh = 0, mm = 0] = clock.split(':').map(Number)
  const total = Math.min(24 * 60 - 1, Math.max(0, hh * 60 + mm + minutes))
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}
