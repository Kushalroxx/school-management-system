import type { AcademicActionState } from "@/lib/validations/academic"

export function ActionFeedback({ state }: { state: AcademicActionState }) {
  if (!state.message) {
    return null
  }

  return (
    <p
      aria-live="polite"
      className={
        state.success
          ? "text-sm font-medium text-primary"
          : "text-sm font-medium text-destructive"
      }
    >
      {state.message}
    </p>
  )
}
