import type { TimetableNotice } from '@/api'
import { Notice } from '@/shared/ui/notice'

/** Shown when some of the days are past the published transit timetable. */
export function TimetableNoticeBanner({ notices }: { notices: TimetableNotice[] }) {
  if (notices.length === 0) return null
  return (
    <Notice tone="warning" title="Transit times are a best guess">
      {notices.map((notice) => (
        <p key={notice.day}>{notice.message}</p>
      ))}
    </Notice>
  )
}
