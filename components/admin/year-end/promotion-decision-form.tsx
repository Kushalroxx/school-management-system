"use client"

import { useActionState, useState } from "react"

import { applyPromotionDecisionsAction } from "@/app/actions/year-end"
import { Button } from "@/components/ui/button"
import { formatInr } from "@/lib/studentLifecycle/format"
import {
  emptyYearEndActionState,
  type YearEndActionState,
} from "@/lib/validations/year-end"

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
  const hasTargetYear = targetYearId !== null
  const [decision, setDecision] = useState<"promote" | "repeat" | "graduate">(
    currentDecision ?? (hasTargetYear ? "promote" : "graduate")
  )
  const [acknowledged, setAcknowledged] = useState(false)
  const [state, formAction, pending] = useActionState<
    YearEndActionState,
    FormData
  >(applyPromotionDecisionsAction, emptyYearEndActionState)

  const effectiveDecision =
    !hasTargetYear && decision !== "graduate" ? "graduate" : decision
  const needsConfirm = effectiveDecision === "graduate"

  return (
    <form action={formAction} className="space-y-2">
      <input name="sourceYearId" type="hidden" value={sourceYearId} />
      <input name="targetYearId" type="hidden" value={targetYearId ?? ""} />
      <input name="applicationIds" type="hidden" value={applicationId} />

      <div className="flex items-center gap-2">
        <select
          aria-label={`Year-end decision for ${studentName}`}
          className="h-9 min-w-0 flex-1 rounded-lg border bg-background px-2 text-sm"
          name="decision"
          onChange={(event) => {
            const value = event.currentTarget.value
            if (
              value === "promote" ||
              value === "repeat" ||
              value === "graduate"
            ) {
              setDecision(value)
              setAcknowledged(false)
            }
          }}
          value={effectiveDecision}
        >
          <option disabled={!hasTargetYear} value="promote">
            Promote
          </option>
          <option disabled={!hasTargetYear} value="repeat">
            Repeat
          </option>
          <option value="graduate">Graduate</option>
        </select>
        <Button
          disabled={pending || (needsConfirm && !acknowledged)}
          size="sm"
          type="submit"
          variant={currentDecision ? "outline" : "default"}
        >
          {pending ? "Saving..." : "Apply"}
        </Button>
      </div>

      {!hasTargetYear ? (
        <p className="text-[11px] text-muted-foreground">
          Select a destination year above to enable Promote or Repeat.
        </p>
      ) : null}

      {needsConfirm ? (
        <label
          className={`flex items-start gap-2 rounded-lg border px-2.5 py-2 text-xs ${
            unpaidBalancePaise > 0
              ? "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
              : "bg-background text-muted-foreground"
          }`}
        >
          <input
            checked={acknowledged}
            className="mt-0.5"
            name="acknowledgeUnpaidBalance"
            onChange={(event) => setAcknowledged(event.currentTarget.checked)}
            type="checkbox"
            value="true"
          />
          <span>
            {unpaidBalancePaise > 0
              ? `I acknowledge ${studentName}'s unpaid balance of ${formatInr(unpaidBalancePaise)}.`
              : `Confirm graduating ${studentName} (no unpaid balance).`}
          </span>
        </label>
      ) : null}

      {state.message ? (
        <p
          aria-live="polite"
          className={
            state.success
              ? "text-xs font-medium text-primary"
              : "text-xs font-medium text-destructive"
          }
        >
          {state.message}
        </p>
      ) : null}
    </form>
  )
}