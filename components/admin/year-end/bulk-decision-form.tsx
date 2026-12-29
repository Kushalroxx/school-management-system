"use client"

import { useActionState, useState } from "react"

import { applyPromotionDecisionsAction } from "@/app/actions/year-end"
import { Button } from "@/components/ui/button"
import { formatInr } from "@/lib/studentLifecycle/format"
import {
  emptyYearEndActionState,
  type YearEndActionState,
} from "@/lib/validations/year-end"

export function BulkDecisionForm({
  sourceYearId,
  targetYearId,
  selectedIds,
  hiddenSelectedCount,
  selectedUnpaidCount,
  selectedUnpaidTotalPaise,
  onClear,
}: {
  sourceYearId: number
  targetYearId: number | null
  selectedIds: number[]
  hiddenSelectedCount: number
  selectedUnpaidCount: number
  selectedUnpaidTotalPaise: number
  onClear: () => void
}) {
  const hasTargetYear = targetYearId !== null
  const [decision, setDecision] = useState<"promote" | "repeat" | "graduate">(
    hasTargetYear ? "promote" : "graduate"
  )
  const [acknowledged, setAcknowledged] = useState(false)
  const [state, formAction, pending] = useActionState<
    YearEndActionState,
    FormData
  >(applyPromotionDecisionsAction, emptyYearEndActionState)

  const selectedCount = selectedIds.length
  const effectiveDecision =
    !hasTargetYear && decision !== "graduate" ? "graduate" : decision

  if (selectedCount === 0 && !state.message) return null

  const needsConfirm = effectiveDecision === "graduate" && selectedCount > 0

  return (
    <div className="sticky bottom-3 z-20 mx-auto max-w-5xl rounded-xl border bg-card p-4 shadow-lg">
      <form action={formAction} className="space-y-3">
        <input name="sourceYearId" type="hidden" value={sourceYearId} />
        <input name="targetYearId" type="hidden" value={targetYearId ?? ""} />
        {selectedIds.map((id) => (
          <input key={id} name="applicationIds" type="hidden" value={id} />
        ))}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm">
            {selectedCount > 0 ? (
              <>
                <span className="font-semibold">
                  {selectedCount} student{selectedCount === 1 ? "" : "s"}{" "}
                  selected
                </span>
                {hiddenSelectedCount > 0 ? (
                  <span className="ml-2 text-xs text-muted-foreground">
                    ({hiddenSelectedCount} hidden by current filters)
                  </span>
                ) : null}
                {selectedUnpaidCount > 0 ? (
                  <p className="text-xs font-medium text-destructive">
                    {selectedUnpaidCount} with unpaid balance (
                    {formatInr(selectedUnpaidTotalPaise)} total)
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    No unpaid balances in selection
                  </p>
                )}
              </>
            ) : (
              <span className="text-xs text-muted-foreground">
                No students selected
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {selectedCount > 0 ? (
              <>
                <select
                  aria-label="Bulk decision for selected students"
                  className="h-9 rounded-lg border bg-background px-3 text-sm"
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
                    Promote to next class
                  </option>
                  <option disabled={!hasTargetYear} value="repeat">
                    Repeat same class
                  </option>
                  <option value="graduate">Graduate</option>
                </select>
                <Button
                  disabled={pending || (needsConfirm && !acknowledged)}
                  size="sm"
                  type="submit"
                >
                  {pending
                    ? "Applying..."
                    : `Apply to ${selectedCount} selected`}
                </Button>
                <Button
                  onClick={() => {
                    setAcknowledged(false)
                    onClear()
                  }}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  Clear
                </Button>
              </>
            ) : null}
          </div>
        </div>

        {needsConfirm ? (
          <label
            className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
              selectedUnpaidCount > 0
                ? "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                : "bg-muted/30 text-muted-foreground"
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
              {selectedUnpaidCount > 0
                ? `I reviewed the unpaid balances (${selectedUnpaidCount} student${selectedUnpaidCount === 1 ? "" : "s"}, ${formatInr(selectedUnpaidTotalPaise)} total) and acknowledge graduating them.`
                : `Confirm graduating ${selectedCount} selected student${selectedCount === 1 ? "" : "s"} (all-year balances are clear).`}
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
    </div>
  )
}