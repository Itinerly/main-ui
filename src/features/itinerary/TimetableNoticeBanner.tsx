import type { TimetableNotice } from '@/api'
import { Notice } from '@/shared/ui/notice'

/** Shown when the trip date is past the published transit timetable. */
export function TimetableNoticeBanner({ notice }: { notice: TimetableNotice }) {
  return (
    <Notice tone="warning" title="Transit times are a best guess">
      {notice.message}
    </Notice>
  )
}
