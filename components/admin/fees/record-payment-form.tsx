"use client"

import { useActionState, useState } from "react"

import { recordFeePaymentAction } from "@/app/actions/fees"
import { ActionFeedback } from "@/components/admin/academic-setup/action-feedback"
import { Button } from "@/components/ui/button"
import { emptyFeeActionState } from "@/lib/validations/fees"

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
})

export type PaymentDueOption = {
  id: number
  studentName: string
  studentNumber: string
  className?: string
  sectionName?: string
  semester: number
  balancePaise: number
}

export function RecordPaymentForm({
  dues,
  initialDueId,
  lockDue = false,
}: {
  dues: PaymentDueOption[]
  initialDueId?: number
  lockDue?: boolean
}) {
  const [state, formAction, pending] = useActionState(
    recordFeePaymentAction,
    emptyFeeActionState
  )
  const [selectedDueId, setSelectedDueId] = useState(
    initialDueId ? String(initialDueId) : ""
  )
  const [amount, setAmount] = useState("")
  const [handledState, setHandledState] = useState(state)

  if (state !== handledState) {
    setHandledState(state)
    if (state.success) {
      setAmount("")
    }
  }

  const outstandingDues = dues.filter((due) => due.balancePaise > 0)
  const selectedDue = lockDue
    ? outstandingDues.find((due) => String(due.id) === String(initialDueId))
    : (outstandingDues.find((due) => String(due.id) === selectedDueId) ??
      outstandingDues[0])

  const parsedAmount = Number(amount)
  const validAmount =
    amount.trim() !== "" && Number.isFinite(parsedAmount) && parsedAmount > 0

  if (lockDue && !selectedDue) {
    return (
      <div className="space-y-2">
        <ActionFeedback
          state={{
            message: state.message || "This due is already paid in full.",
            success: state.success || true,
          }}
        />
      </div>
    )
  }

  const halfPaise = selectedDue ? Math.round(selectedDue.balancePaise / 2) : 0

  return (
    <form action={formAction} className="space-y-3">
      {selectedDue ? (
        <>
          {lockDue ? (
            <input name="feeDueId" type="hidden" value={selectedDue.id} />
          ) : (
            <label className="block space-y-1.5 text-sm font-medium">
              <span>Student and semester</span>
              <select
                className="h-10 w-full rounded-lg border bg-background px-3 text-sm font-normal"
                name="feeDueId"
                onChange={(event) => {
                  setSelectedDueId(event.currentTarget.value)
                  setAmount("")
                }}
                required
                value={String(selectedDue.id)}
              >
                {outstandingDues.map((due) => {
                  const classInfo =
                    due.className || due.sectionName
                      ? ` · ${[due.className, due.sectionName].filter(Boolean).join(" ")}`
                      : ""
                  return (
                    <option key={due.id} value={due.id}>
                      {due.studentName} ({due.studentNumber}
                      {classInfo}) · Sem {due.semester} · Due{" "}
                      {inr.format(due.balancePaise / 100)}
                    </option>
                  )
                })}
              </select>
            </label>
          )}

          <div className="space-y-1.5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                className="font-medium"
                htmlFor={
                  lockDue ? `pay-amount-${selectedDue.id}` : "pay-amount-top"
                }
              >
                Payment received (INR)
              </label>
              <div className="flex items-center gap-1.5">
                {selectedDue.balancePaise >= 200 ? (
                  <button
                    className="rounded-md border bg-background px-2 py-1 text-xs font-medium hover:bg-muted"
                    onClick={() => setAmount((halfPaise / 100).toFixed(2))}
                    type="button"
                  >
                    Half ({inr.format(halfPaise / 100)})
                  </button>
                ) : null}
                <button
                  className="rounded-md border border-primary/40 bg-primary/10 px-2 py-1 text-xs font-medium text-primary hover:bg-primary/20"
                  onClick={() =>
                    setAmount((selectedDue.balancePaise / 100).toFixed(2))
                  }
                  type="button"
                >
                  Full ({inr.format(selectedDue.balancePaise / 100)})
                </button>
              </div>
            </div>
            <input
              className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
              id={lockDue ? `pay-amount-${selectedDue.id}` : "pay-amount-top"}
              inputMode="decimal"
              max={(selectedDue.balancePaise / 100).toFixed(2)}
              min="0.01"
              name="amount"
              onChange={(event) => setAmount(event.currentTarget.value)}
              placeholder={`Max ${(selectedDue.balancePaise / 100).toFixed(2)}`}
              required
              step="0.01"
              type="number"
              value={amount}
            />
          </div>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          No outstanding student dues are available for payment.
        </p>
      )}

      <ActionFeedback
        state={{
          message: state.message,
          success: state.success,
        }}
      />

      <Button disabled={pending || !selectedDue} size="sm" type="submit">
        {pending
          ? "Recording..."
          : validAmount
            ? `Record ${inr.format(parsedAmount)}`
            : "Record office payment"}
      </Button>
    </form>
  )
}