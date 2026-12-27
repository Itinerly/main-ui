import type { City } from '@/features/city'
import { toRequest, visibleDraft } from './request'
import { usePlanner } from './store'

/** Ask for routes with what the draft says. False when the draft is not complete. */
export function useBuild(city: City): () => boolean {
  const { draft: kept, submit } = usePlanner()
  return () => {
    const draft = visibleDraft(kept)
    const request = toRequest(draft, city)
    if (!request) return false
    const name = draft.startPoint?.name ?? ''
    submit({
      request,
      startName: name,
      endName: draft.endPoint?.name ?? name,
      must: draft.must,
      avoid: draft.avoid,
    })
    return true
  }
}
