"use client"

import { useActionState } from "react"

import { applyPromotionDecisionsAction } from "@/app/actions/year-end"
import { Button } from "@/components/ui/button"
import {
  emptyYearEndActionState,
  type YearEndActionState,
} from "@/lib/validations/year-end"

export function BulkDecisionForm({
  sourceYearId,
  targetYearId,
  disabled,
}: {
  sourceYearId: number
  targetYearId: number | null
  disabled?: boolean
}) {
  const [state, formAction, pending] = useActionState<
    YearEndActionState,
    FormData
  >(applyPromotionDecisionsAction, emptyYearEndActionState)

  return (
    <form
      action={formAction}
      className="flex flex-col gap-3 rounded-xl border bg-card p-5 sm:flex-row sm:items-end"
      id="year-end-bulk-form"
    >
      <input name="sourceYearId" type="hidden" value={sourceYearId} />
      <input name="targetYearId" type="hidden" value={targetYearId ?? ""} />
      <label className="block space-y-1.5 text-sm font-medium sm:w-56">
        Decision for selected students
        <select
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          defaultValue="promote"
          name="decision"
        >
          <option value="promote">Promote to next class</option>
          <option value="repeat">Repeat the same class</option>
          <option value="graduate">Graduate</option>
        </select>
      </label>
      <Button disabled={pending || disabled} type="submit">
        {pending ? "Applying..." : "Apply to selected"}
      </Button>
      {state.message ? (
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
      ) : null}
    </form>
  )
}
