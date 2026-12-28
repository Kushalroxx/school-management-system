"use client"

import { useActionState } from "react"

import { applyPromotionDecisionsAction } from "@/app/actions/year-end"
import { Button } from "@/components/ui/button"
import {
  emptyYearEndActionState,
  type YearEndActionState,
} from "@/lib/validations/year-end"

export function PromotionDecisionForm({
  sourceYearId,
  targetYearId,
  applicationId,
  currentDecision,
}: {
  sourceYearId: number
  targetYearId: number | null
  applicationId: number
  currentDecision?: "promote" | "repeat" | "graduate"
}) {
  const [state, formAction, pending] = useActionState<
    YearEndActionState,
    FormData
  >(applyPromotionDecisionsAction, emptyYearEndActionState)

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <input name="sourceYearId" type="hidden" value={sourceYearId} />
      <input name="targetYearId" type="hidden" value={targetYearId ?? ""} />
      <input name="applicationIds" type="hidden" value={applicationId} />
      <select
        aria-label="Year-end decision"
        className="h-9 rounded-lg border bg-background px-2 text-sm"
        defaultValue={currentDecision ?? "promote"}
        name="decision"
      >
        <option value="promote">Promote</option>
        <option value="repeat">Repeat</option>
        <option value="graduate">Graduate</option>
      </select>
      <Button disabled={pending} size="sm" type="submit" variant="outline">
        {pending ? "Saving..." : "Apply"}
      </Button>
      {state.message ? (
        <p
          aria-live="polite"
          className={
            state.success
              ? "w-full text-xs font-medium text-primary"
              : "w-full text-xs font-medium text-destructive"
          }
        >
          {state.message}
        </p>
      ) : null}
    </form>
  )
}
