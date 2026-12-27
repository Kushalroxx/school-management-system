"use client"

import { useActionState } from "react"

import { recordFeePaymentAction } from "@/app/actions/fees"
import { ActionFeedback } from "@/components/admin/academic-setup/action-feedback"
import { Button } from "@/components/ui/button"
import { emptyFeeActionState } from "@/lib/validations/fees"

export function RecordPaymentForm({
  feeDueId,
  balancePaise,
}: {
  feeDueId: number
  balancePaise: number
}) {
  const [state, formAction, pending] = useActionState(
    recordFeePaymentAction,
    emptyFeeActionState
  )

  return (
    <form action={formAction} className="space-y-3">
      <input name="feeDueId" type="hidden" value={feeDueId} />
      <label className="block space-y-1.5 text-sm font-medium">
        Payment received (INR)
        <input
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          inputMode="decimal"
          max={(balancePaise / 100).toFixed(2)}
          min="0.01"
          name="amount"
          placeholder={(balancePaise / 100).toFixed(2)}
          required
          step="0.01"
          type="number"
        />
      </label>
      <ActionFeedback
        state={{
          message: state.message,
          success: state.success,
        }}
      />
      <Button disabled={pending || balancePaise <= 0} size="sm" type="submit">
        {pending ? "Recording..." : "Record office payment"}
      </Button>
    </form>
  )
}
