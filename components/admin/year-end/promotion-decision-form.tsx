"use client"

import { useActionState, useState } from "react"

import { applyPromotionDecisionsAction } from "@/app/actions/year-end"
import { Button } from "@/components/ui/button"
import {
  emptyYearEndActionState,
  type YearEndActionState,
} from "@/lib/validations/year-end"
import { formatInr } from "@/lib/studentLifecycle/format"

export function PromotionDecisionForm({
  sourceYearId,
  targetYearId,
  applicationId,
  currentDecision,
  studentName,
  unpaidBalancePaise,
}: {
  sourceYearId: number
  targetYearId: number | null
  applicationId: number
  currentDecision?: "promote" | "repeat" | "graduate"
  studentName: string
  unpaidBalancePaise: number
}) {
  const [decision, setDecision] = useState(currentDecision ?? "promote")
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
        onChange={(event) => {
          const value = event.currentTarget.value
          if (value === "promote" || value === "repeat" || value === "graduate") {
            setDecision(value)
          }
        }}
        value={decision}
        name="decision"
      >
        <option value="promote">Promote</option>
        <option value="repeat">Repeat</option>
        <option value="graduate">Graduate</option>
      </select>
      {decision === "graduate" ? (
        <label className="flex items-start gap-2 text-xs text-muted-foreground">
          <input
            className="mt-0.5"
            name="acknowledgeUnpaidBalance"
            type="checkbox"
            value="true"
          />
          <span>
            I reviewed {studentName}&apos;s all-year balance of{" "}
            {formatInr(unpaidBalancePaise)} shown above and acknowledge it.
          </span>
        </label>
      ) : null}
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
