"use client"

import { useActionState, useState } from "react"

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
  const [decision, setDecision] = useState<"promote" | "repeat" | "graduate">(
    "promote"
  )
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
          onChange={(event) => {
            const value = event.currentTarget.value
            if (
              value === "promote" ||
              value === "repeat" ||
              value === "graduate"
            ) {
              setDecision(value)
            }
          }}
          value={decision}
          name="decision"
        >
          <option value="promote">Promote to next class</option>
          <option value="repeat">Repeat the same class</option>
          <option value="graduate">Graduate</option>
        </select>
      </label>
      {decision === "graduate" ? (
        <label className="flex items-start gap-2 text-xs text-muted-foreground sm:max-w-sm">
          <input
            className="mt-0.5"
            name="acknowledgeUnpaidBalance"
            type="checkbox"
            value="true"
          />
          <span>
            I reviewed the selected students&apos; all-year balances shown in
            the table and acknowledge any unpaid amounts.
          </span>
        </label>
      ) : null}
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
