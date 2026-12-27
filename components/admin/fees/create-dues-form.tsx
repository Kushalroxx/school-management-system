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
  const selectedStudent = students.find(
    (student) => String(student.applicationId) === selectedApplicationId
  )
  const bulkMaxSemester =
    students.length > 0
      ? Math.min(...students.map((student) => student.semesterCount ?? 12))
      : 12
  const maxSemester = selectedStudent?.semesterCount ?? bulkMaxSemester

  return (
    <form action={formAction} className="space-y-4">
      <label className="block space-y-1.5 text-sm font-medium">
        Student
        <select
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          name="applicationId"
          value={selectedApplicationId}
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
        >
          <option value="">Create for all placed students</option>
          {students.map((student) => (
            <option key={student.applicationId} value={student.applicationId}>
              {student.studentName} — {student.studentNumber},{" "}
              {student.className} {student.sectionName}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1.5 text-sm font-medium">
        Semester
        <input
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          value={semester}
          min={1}
          max={maxSemester}
          name="semester"
          required
          type="number"
          onChange={(event) => setSemester(event.currentTarget.value)}
        />
      </label>
      <label className="block space-y-1.5 text-sm font-medium">
        How much every student should pay
        <input
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          inputMode="decimal"
          name="amountPerStudent"
          placeholder="Leave blank to use configured fees"
          type="text"
        />
      </label>
      <p className="text-xs text-muted-foreground">
        Entering an amount sets the same total due for each selected student.
        Leave it blank to calculate each due from class, stream, and
        selected-subject fees.
      </p>
      <p className="text-xs text-muted-foreground">
        Semester {maxSemester} is the maximum allowed for this selection.
      </p>
      <ActionFeedback
        state={{
          message: state.message,
          success: state.success,
        }}
      />
      <Button disabled={pending || students.length === 0} type="submit">
        {pending ? "Creating..." : "Create semester dues"}
      </Button>
      {students.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Place at least one student before creating dues.
        </p>
      ) : null}
    </form>
  )
}
