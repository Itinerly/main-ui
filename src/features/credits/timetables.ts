import { queryOptions } from '@tanstack/react-query'
import { getTimetableInfo } from '@/api'
import type { Lang } from '@/shared/i18n'

/** The day a city's timetables were last updated (`null` when the backend cannot tell). */
export const timetableDateQuery = (slug: string) =>
  queryOptions({
    queryKey: ['timetable-date', slug],
    queryFn: async ({ signal }) => (await getTimetableInfo(slug, signal)).updated ?? null,
    staleTime: 10 * 60_000,
  })

/** "2026-12-31" as the language writes a date. The day is the backend's, so no time zone shifts it. */
export function formatDay(day: string, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : lang, {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${day}T00:00:00Z`))
}
