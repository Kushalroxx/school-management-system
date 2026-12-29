"use client"

import { useActionState, useState } from "react"

import { createSemesterDuesAction } from "@/app/actions/fees"
import { ActionFeedback } from "@/components/admin/academic-setup/action-feedback"
import { Button } from "@/components/ui/button"
import { emptyFeeActionState } from "@/lib/validations/fees"

type StudentOption = {
  applicationId: number
  studentName: string
  studentNumber: string
  className: string
  sectionName: string
  semesterCount: number | null
}

export function CreateDuesForm({ students }: { students: StudentOption[] }) {
  const [state, formAction, pending] = useActionState(
    createSemesterDuesAction,
    emptyFeeActionState
  )
  const [selectedApplicationId, setSelectedApplicationId] = useState("")
  const [semester, setSemester] = useState("1")
  const [amountMode, setAmountMode] = useState<"configured" | "custom">(
    "configured"
  )
  const [customAmount, setCustomAmount] = useState("")

  const selectedStudent = students.find(
    (student) => String(student.applicationId) === selectedApplicationId
  )
  const bulkMaxSemester =
    students.length > 0
      ? Math.min(...students.map((student) => student.semesterCount ?? 12))
      : 12
  const maxSemester = selectedStudent?.semesterCount ?? bulkMaxSemester
  const targetLabel = selectedStudent
    ? `${selectedStudent.studentName} (${selectedStudent.studentNumber})`
    : `all ${students.length} placed student${students.length === 1 ? "" : "s"}`

  return (
    <form action={formAction} className="space-y-4">
      <label className="block space-y-1.5 text-sm font-medium">
        <span>Target student</span>
        <select
          className="h-10 w-full rounded-lg border bg-background px-3 text-sm font-normal"
          name="applicationId"
          onChange={(event) => {
            const nextApplicationId = event.currentTarget.value
            const nextStudent = students.find(
              (student) => String(student.applicationId) === nextApplicationId
            )
            const nextMaxSemester =
              nextStudent?.semesterCount ?? bulkMaxSemester
            setSelectedApplicationId(nextApplicationId)
            setSemester((currentSemester) =>
              String(Math.min(Number(currentSemester) || 1, nextMaxSemester))
            )
          }}
          value={selectedApplicationId}
        >
          <option value="">
            All placed students ({students.length})
          </option>
          {students.map((student) => (
            <option key={student.applicationId} value={student.applicationId}>
              {student.studentName} — {student.studentNumber} (
              {student.className} {student.sectionName})
            </option>
          ))}
        </select>
      </label>

      <div className="space-y-1.5 text-sm">
        <label className="block font-medium" htmlFor="create-dues-semester">
          Semester
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <input
            className="h-10 w-24 rounded-lg border bg-background px-3 font-normal"
            id="create-dues-semester"
            max={maxSemester}
            min={1}
            name="semester"
            onChange={(event) => setSemester(event.currentTarget.value)}
            required
            type="number"
            value={semester}
          />
          {maxSemester <= 6
            ? Array.from({ length: maxSemester }, (_, i) => i + 1).map(
                (sem) => (
                  <button
                    className={`h-9 rounded-lg border px-3 text-xs font-medium transition-colors ${
                      semester === String(sem)
                        ? "border-primary bg-primary text-primary-foreground"
                        : "bg-background hover:bg-muted"
                    }`}
                    key={sem}
                    onClick={() => setSemester(String(sem))}
                    type="button"
                  >
                    Sem {sem}
                  </button>
                )
              )
            : null}
        </div>
        <p className="text-xs text-muted-foreground">
          Allowed range: 1 to {maxSemester} for this selection.
        </p>
      </div>

      <div className="space-y-2 text-sm">
        <p className="font-medium">Fee amount source</p>
        <div className="grid gap-2 sm:grid-cols-2">
          <button
            className={`rounded-lg border p-3 text-left transition-colors ${
              amountMode === "configured"
                ? "border-primary bg-primary/5"
                : "bg-background hover:bg-muted/50"
            }`}
            onClick={() => setAmountMode("configured")}
            type="button"
          >
            <p className="font-medium">Use configured fees</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Auto-calculates from class, stream, and subject fees.
            </p>
          </button>
          <button
            className={`rounded-lg border p-3 text-left transition-colors ${
              amountMode === "custom"
                ? "border-primary bg-primary/5"
                : "bg-background hover:bg-muted/50"
            }`}
            onClick={() => setAmountMode("custom")}
            type="button"
          >
            <p className="font-medium">Set custom flat amount</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Applies the same total due to each selected student.
            </p>
          </button>
        </div>

        {amountMode === "configured" ? (
          <input name="amountPerStudent" type="hidden" value="" />
        ) : (
          <label className="block space-y-1 pt-1">
            <span className="text-xs font-medium text-muted-foreground">
              Amount per student (INR)
            </span>
            <input
              className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
              inputMode="decimal"
              min="0"
              name="amountPerStudent"
              onChange={(event) => setCustomAmount(event.currentTarget.value)}
              placeholder="e.g. 2500.00"
              required
              step="0.01"
              type="number"
              value={customAmount}
            />
          </label>
        )}
      </div>

      <ActionFeedback
        state={{
          message: state.message,
          success: state.success,
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="text-xs text-muted-foreground">
          Will create Semester {semester || "1"} dues for{" "}
          <strong className="text-foreground">{targetLabel}</strong>.
        </p>
        <Button disabled={pending || students.length === 0} type="submit">
          {pending ? "Creating..." : "Create semester dues"}
        </Button>
      </div>

      {students.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Place at least one student before creating dues.
        </p>
      ) : null}
    </form>
  )
}