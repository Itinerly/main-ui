import { useNavigate } from '@tanstack/react-router'
import { usePlacePicks, usePlanner } from '@/features/planner'

/** The way back to the form, with the settings of the plan on the map and the places picked on it. */
export function useEditPlan(): () => void {
  const navigate = useNavigate()
  const { settings } = usePlacePicks()
  const updateDraft = usePlanner((s) => s.updateDraft)
  return () => {
    updateDraft(settings)
    navigate({ to: '/plan' })
  }
}
