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

function formatClassInfo(due: PaymentDueOption) {
  if (!due.className && !due.sectionName) return ""
  return [due.className, due.sectionName].filter(Boolean).join(" ")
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
  const initialDue = initialDueId
    ? dues.find((due) => due.id === initialDueId)
    : undefined
  const [selectedStudentNumber, setSelectedStudentNumber] = useState(
    initialDue?.studentNumber ?? ""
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
  const lockedDue = lockDue
    ? outstandingDues.find((due) => String(due.id) === String(initialDueId))
    : undefined

  const students = Array.from(
    new Map(
      dues
        .filter(
          (due) => !lockDue || due.studentNumber === initialDue?.studentNumber
        )
        .map((due) => [
          due.studentNumber,
          {
            studentNumber: due.studentNumber,
            studentName: due.studentName,
            classInfo: formatClassInfo(due),
          },
        ])
    ).values()
  )
  const initialStudent = initialDue
    ? students.find(
        (student) => student.studentNumber === initialDue.studentNumber
      )
    : undefined
  const defaultStudent =
    students.find((student) =>
      dues.some(
        (due) =>
          due.studentNumber === student.studentNumber && due.balancePaise > 0
      )
    ) ?? students[0]
  const selectedStudent = lockDue
    ? initialStudent
    : (students.find(
        (student) => student.studentNumber === selectedStudentNumber
      ) ??
      initialStudent ??
      defaultStudent)
  const studentDues = selectedStudent
    ? outstandingDues.filter(
        (due) => due.studentNumber === selectedStudent.studentNumber
      )
    : []
  const selectedDue = lockDue
    ? lockedDue
    : (studentDues.find((due) => String(due.id) === selectedDueId) ??
      studentDues[0])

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
      {lockDue && selectedDue ? (
        <input name="feeDueId" type="hidden" value={selectedDue.id} />
      ) : students.length > 0 ? (
        <>
          <label className="block space-y-1.5 text-sm font-medium">
            <span>Student</span>
            <select
              className="h-10 w-full rounded-lg border bg-background px-3 text-sm font-normal"
              onChange={(event) => {
                setSelectedStudentNumber(event.currentTarget.value)
                setSelectedDueId("")
                setAmount("")
              }}
              value={selectedStudent?.studentNumber ?? ""}
            >
              {students.map((student) => {
                const hasOutstanding = dues.some(
                  (due) =>
                    due.studentNumber === student.studentNumber &&
                    due.balancePaise > 0
                )
                return (
                  <option
                    key={student.studentNumber}
                    value={student.studentNumber}
                  >
                    {student.studentName} — {student.studentNumber}
                    {student.classInfo ? ` · ${student.classInfo}` : ""}
                    {hasOutstanding ? "" : " · fees cleared"}
                  </option>
                )
              })}
            </select>
          </label>

          {selectedDue ? (
            <label className="block space-y-1.5 text-sm font-medium">
              <span>Semester due</span>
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
                {studentDues.map((due) => {
                  const classInfo = formatClassInfo(due)
                  return (
                    <option key={due.id} value={due.id}>
                      Semester {due.semester}
                      {classInfo ? ` · ${classInfo}` : ""} · Due{" "}
                      {inr.format(due.balancePaise / 100)}
                    </option>
                  )
                })}
              </select>
            </label>
          ) : (
            <p className="rounded-lg border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
              All fees for this student are paid. There are no outstanding dues
              to record.
            </p>
          )}
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          Create semester dues before recording a payment.
        </p>
      )}

      {selectedDue ? (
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
      ) : null}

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
