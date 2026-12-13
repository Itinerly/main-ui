/**
 * Wall-clock times in a named timezone, using only the browser's Intl.
 *
 * The backend rejects times without a UTC offset, and the offset of a city changes with
 * daylight saving, so it is looked up for the actual day rather than assumed.
 */

/** Minutes east of UTC that `timeZone` is at `instant`, e.g. 60 for Warsaw in winter. */
function offsetMinutes(instant: Date, timeZone: string): number {
  const name = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
    .formatToParts(instant)
    .find((part) => part.type === 'timeZoneName')?.value
  const match = name?.match(/GMT([+-])(\d{2}):(\d{2})/)
  if (!match) return 0 // "GMT" alone means UTC
  const [, sign, hours, minutes] = match
  return (sign === '-' ? -1 : 1) * (Number(hours) * 60 + Number(minutes))
}

function formatOffset(minutes: number): string {
  const sign = minutes < 0 ? '-' : '+'
  const abs = Math.abs(minutes)
  const hh = String(Math.floor(abs / 60)).padStart(2, '0')
  const mm = String(abs % 60).padStart(2, '0')
  return `${sign}${hh}:${mm}`
}

/** `('2026-12-05', '10:00', 'Europe/Warsaw')` -> `'2026-12-05T10:00:00+01:00'`. */
export function zonedIso(date: string, time: string, timeZone: string): string {
  const [y, m, d] = date.split('-').map(Number)
  const [hh, mm] = time.split(':').map(Number)
  const wallAsUtc = Date.UTC(y ?? 0, (m ?? 1) - 1, d ?? 1, hh ?? 0, mm ?? 0)
  // First guess the offset at the wall time read as UTC, then correct once: this lands on
  // the right side of a daylight-saving switch.
  const guess = offsetMinutes(new Date(wallAsUtc), timeZone)
  const offset = offsetMinutes(new Date(wallAsUtc - guess * 60_000), timeZone)
  return `${date}T${time}:00${formatOffset(offset)}`
}

/** Today's date in `timeZone`, as `YYYY-MM-DD`. */
export function todayIn(timeZone: string, now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(now)
}

/** `'2026-12-05T09:30:00+00:00'` -> `'10:30'` when shown for Warsaw. */
export function formatClock(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

export type Weekday =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday'

/** The weekday it is in `timeZone`, lower-case, matching the backend's opening-hours keys. */
export function weekdayIn(timeZone: string, now = new Date()): Weekday {
  return new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'long' })
    .format(now)
    .toLowerCase() as Weekday
}

/** A wall-clock date as an instant at midnight UTC, so no timezone or clock change shifts it. */
function dateAsUtc(date: string): Date {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y ?? 0, (m ?? 1) - 1, d ?? 1))
}

/** `('2026-12-31', 1)` -> `'2027-01-01'`. */
export function addDays(date: string, days: number): string {
  const day = dateAsUtc(date)
  day.setUTCDate(day.getUTCDate() + days)
  return day.toISOString().slice(0, 10)
}

/** `'2026-12-08'` -> `'tuesday'`. */
export function weekdayOf(date: string): Weekday {
  return weekdayIn('UTC', dateAsUtc(date))
}

/** `'2026-12-08'` -> `'Tue 8 Dec'`. A wall-clock date, so no timezone shifts it. */
export function formatDay(date: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).formatToParts(dateAsUtc(date))
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return `${part('weekday')} ${part('day')} ${part('month')}`
}

/** `'2026-12-08'` -> `'Tue'`. */
export function formatWeekday(date: string): string {
  return formatDay(date).split(' ')[0] ?? ''
}

/** `('2026-12-11', '2026-12-13')` -> `'Fri 11 – Sun 13 Dec'`, naming both months if they differ. */
export function formatDayRange(first: string, last: string): string {
  const [from, to] = [formatDay(first), formatDay(last)]
  const sameMonth = first.slice(0, 7) === last.slice(0, 7)
  return `${sameMonth ? from.split(' ').slice(0, 2).join(' ') : from} – ${to}`
}
