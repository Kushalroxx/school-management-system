"use client"

import { useActionState, useState } from "react"

import { createExamAction } from "@/app/actions/exam"
import { ActionFeedback } from "@/components/admin/academic-setup/action-feedback"
import { Button } from "@/components/ui/button"
import { emptyExamActionState } from "@/lib/validations/exam"

type ExamOffering = {
  academicYearClassId: number
  className: string
  yearLabel: string
  boardName: string
  semesterCount: number
}

export function ExamForm({ offerings }: { offerings: ExamOffering[] }) {
  const [selectedOfferingId, setSelectedOfferingId] = useState("")
  const [state, formAction, pending] = useActionState(
    createExamAction,
    emptyExamActionState
  )
  const selectedOffering = offerings.find(
    (offering) => String(offering.academicYearClassId) === selectedOfferingId
  )

  return (
    <form action={formAction} className="space-y-4">
      <label className="block space-y-1.5 text-sm font-medium">
        Class and academic year
        <select
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          name="academicYearClassId"
          required
          value={selectedOfferingId}
          onChange={(event) => setSelectedOfferingId(event.target.value)}
        >
          <option value="">Select a class</option>
          {offerings.map((offering) => (
            <option
              key={offering.academicYearClassId}
              value={offering.academicYearClassId}
            >
              {offering.className} — {offering.yearLabel}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1.5 text-sm font-medium">
        Board
        <input
          className="h-10 w-full rounded-lg border bg-muted px-3 font-normal"
          placeholder="Choose a class to see its board"
          readOnly
          value={selectedOffering?.boardName ?? ""}
        />
        <span className="block text-xs font-normal text-muted-foreground">
          The board comes from the configured board rules for this class and
          year.
        </span>
      </label>
      <label className="block space-y-1.5 text-sm font-medium">
        Semester
        <input
          className="h-10 w-full rounded-lg border bg-background px-3 font-normal"
          disabled={!selectedOffering}
          max={selectedOffering?.semesterCount ?? 12}
          min={1}
          name="semester"
          required
          type="number"
        />
        {selectedOffering ? (
          <span className="block text-xs font-normal text-muted-foreground">
            {selectedOffering.boardName} allows semesters 1 to{" "}
            {selectedOffering.semesterCount}.
          </span>
        ) : null}
      </label>
      <ActionFeedback state={state} />
      <Button disabled={pending || !selectedOffering} type="submit">
        {pending ? "Creating..." : "Create semester exam"}
      </Button>
      {offerings.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Configure board rules for a class before creating an exam.
        </p>
      ) : null}
    </form>
  )
}
