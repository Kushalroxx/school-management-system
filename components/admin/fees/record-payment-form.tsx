"use client"

import { useActionState, useState } from "react"

import { recordFeePaymentAction } from "@/app/actions/fees"
import { ActionFeedback } from "@/components/admin/academic-setup/action-feedback"
import { Button } from "@/components/ui/button"
import { emptyFeeActionState } from "@/lib/validations/fees"

type PaymentDueOption = {
  id: number
  studentName: string
  studentNumber: string
  semester: number
  balancePaise: number
}

export function RecordPaymentForm({ dues }: { dues: PaymentDueOption[] }) {
  const [state, formAction, pending] = useActionState(
    recordFeePaymentAction,
    emptyFeeActionState
  )
  const [selectedDueId, setSelectedDueId] = useState("")
  const outstandingDues = dues.filter((due) => due.balancePaise > 0)
  const selectedDue =
    outstandingDues.find((due) => String(due.id) === selectedDueId) ??
    outstandingDues[0]

  return (
    <form action={formAction} className="space-y-3">
      {outstandingDues.length > 0 ? (
        <>
          <label className="block space-y-1.5 text-sm font-medium">
            Student and semester
            <select
              className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
              name="feeDueId"
              required
              value={selectedDue ? String(selectedDue.id) : ""}
              onChange={(event) => setSelectedDueId(event.currentTarget.value)}
            >
              {outstandingDues.map((due) => (
                <option key={due.id} value={due.id}>
                  {due.studentName} — {due.studentNumber}, semester{" "}
                  {due.semester} · dues ₹{(due.balancePaise / 100).toFixed(2)}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1.5 text-sm font-medium">
            Payment received (INR)
            <input
              className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
              inputMode="decimal"
              max={
                selectedDue ? (selectedDue.balancePaise / 100).toFixed(2) : ""
              }
              min="0.01"
              name="amount"
              placeholder={
                selectedDue
                  ? (selectedDue.balancePaise / 100).toFixed(2)
                  : undefined
              }
              required
              step="0.01"
              type="number"
            />
          </label>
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
        {pending ? "Recording..." : "Record office payment"}
      </Button>
    </form>
  )
}
